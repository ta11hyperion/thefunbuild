// The application's object storage: the one place that talks to the bucket. Anything the server keeps as a file for
// good (pictures today) is put and fetched through here, each feature under its own prefix of keys. It is set up by
// STORAGE_PROVIDER=ionos with the IONOS_S3_* settings; without them `configured()` is false and nothing is sent. The
// store speaks the S3 protocol (path-style addresses, requests signed with AWS Signature Version 4), written here with
// node's own crypto and fetch.
import { createHash, createHmac } from 'node:crypto';

type Store = { endpoint: string; region: string; bucket: string; id: string; secret: string };
/** The object store, when one is fully set up. */
export const storeOf = (env: Record<string, string | undefined> = process.env): Store | null => {
  const v = (k: string) => env[k]?.trim() ?? '';
  if (v('STORAGE_PROVIDER').toLowerCase() !== 'ionos') return null;
  const s = { endpoint: v('IONOS_S3_ENDPOINT').replace(/\/+$/, ''), region: v('IONOS_S3_REGION') || 'us-east-1', bucket: v('IONOS_S3_BUCKET'), id: v('IONOS_S3_ACCESS_KEY_ID'), secret: v('IONOS_S3_SECRET_ACCESS_KEY') };
  return s.endpoint && s.bucket && s.id && s.secret ? s : null;
};

const sha = (data: Buffer | string) => createHash('sha256').update(data).digest('hex');
const hmac = (key: Buffer | string, data: string) => createHmac('sha256', key).update(data).digest();
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
/** The headers of a signed request for one object (AWS Signature Version 4, the whole body hashed). */
export const signed = (store: Store, method: 'GET' | 'PUT' | 'DELETE', key: string, body: Buffer | null, at: Date, more: Record<string, string> = {}) => sign(store, method, new URL(`${store.endpoint}/${enc(store.bucket)}/${key.split('/').map(enc).join('/')}`), body, at, more);
/** The same for any address of the store. */
export function sign(store: Pick<Store, 'region' | 'id' | 'secret'>, method: 'GET' | 'PUT' | 'DELETE', url: URL, body: Buffer | null, at: Date, more: Record<string, string> = {}): { url: string; headers: Record<string, string> } {
  const stamp = at.toISOString().replace(/[-:]|\.\d{3}/g, ''), day = stamp.slice(0, 8), hash = sha(body ?? '');
  const headers: Record<string, string> = { ...more, host: url.host, 'x-amz-content-sha256': hash, 'x-amz-date': stamp };
  const names = Object.keys(headers).map((h) => h.toLowerCase()).sort(), low = Object.fromEntries(Object.entries(headers).map(([k, x]) => [k.toLowerCase(), x.trim()]));
  const request = [method, url.pathname, '', ...names.map((h) => `${h}:${low[h]}`), '', names.join(';'), hash].join('\n'), scope = `${day}/${store.region}/s3/aws4_request`;
  const key4 = hmac(hmac(hmac(hmac(`AWS4${store.secret}`, day), store.region), 's3'), 'aws4_request'), signature = hmac(key4, ['AWS4-HMAC-SHA256', stamp, scope, sha(request)].join('\n')).toString('hex');
  const { host: _host, ...sent } = headers; void _host;
  return { url: url.toString(), headers: { ...sent, authorization: `AWS4-HMAC-SHA256 Credential=${store.id}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}` } };
}

/** A key is a path of plain names: nothing that could step out of its prefix. */
const KEY = /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/;
const sound = (key: string) => { if (!KEY.test(key) || key.split('/').some((part) => /^\.+$/.test(part))) throw new Error(`not a key of the object store: ${key}`); return key; };
const TIMEOUT_MS = 30_000;

export const objectStorage = {
  /** Whether a store is set up. */
  configured: () => !!storeOf(),
  /** An object is kept under its key. Throws when no store is set up or the store refuses it. */
  async put(key: string, bytes: Buffer, contentType: string): Promise<void> {
    const store = storeOf(); if (!store) throw new Error('no object store is set up');
    const { url, headers } = signed(store, 'PUT', sound(key), bytes, new Date(), { 'content-type': contentType });
    const res = await fetch(url, { method: 'PUT', headers, body: new Uint8Array(bytes), signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`the object store answered ${res.status}`);
  },
  /** Permanently remove this exact object key; repeating a delete is harmless. */
  async remove(key: string): Promise<void> {
    const store = storeOf(); if (!store) throw new Error('no object store is set up');
    const { url, headers } = signed(store, 'DELETE', sound(key), null, new Date());
    const res = await fetch(url, { method: 'DELETE', headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok && res.status !== 404) throw new Error(`the object store answered ${res.status}`);
  },
  /** The object kept under a key, or null when there is none (or no store). Throws when the store cannot be read. */
  async get(key: string): Promise<Buffer | null> {
    const store = storeOf(); if (!store) return null;
    const { url, headers } = signed(store, 'GET', sound(key), null, new Date());
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`the object store answered ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  },
};
