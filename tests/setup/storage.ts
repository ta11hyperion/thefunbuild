// Under Node 26 the jsdom window these UI tests opt into comes up without `localStorage` / `sessionStorage` (Node's
// own experimental storage global, empty unless `--localstorage-file` is given, gets in the way), so tests that clear
// or read storage fail before they start. Give the window (and the global) a plain in-memory Storage when it has none.
class MemoryStorage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  setItem(k: string, v: string) { this.map.set(String(k), String(v)); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
}
const g = globalThis as unknown as Record<string, unknown> & { window?: Record<string, unknown> };
for (const key of ['localStorage', 'sessionStorage'] as const) {
  const w = g.window;
  const have = (w?.[key] ?? g[key]) as unknown;
  const usable = !!have && typeof (have as { getItem?: unknown }).getItem === 'function';
  const storage = usable ? have : new MemoryStorage();
  if (!usable || g[key] !== storage) { try { Object.defineProperty(globalThis, key, { value: storage, configurable: true, writable: true }); } catch { /* read-only global */ } }
  if (w && w !== (globalThis as unknown) && w[key] !== storage) { try { Object.defineProperty(w, key, { value: storage, configurable: true, writable: true }); } catch { /* read-only window */ } }
}
