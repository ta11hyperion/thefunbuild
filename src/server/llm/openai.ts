// The one way into OpenAI. Every OpenAI call (Responses calls, web research, embeddings, images, and the AI SDK's
// OpenAI provider) gets its client here, so the key, timeouts, retries and error classification live in one module.
// Components reach it through the LLM API (./index.ts); tests/llm-boundaries.test.ts allows no other OpenAI import or
// endpoint. Nothing here runs at import time.
import OpenAI from 'openai';
import { createOpenAI } from '@ai-sdk/openai';
import { credentialFor } from './routing';

export type { OpenAI };
/** For scripts that upload files (image edits). */
export { toFile } from 'openai';

export type OpenAiClientOptions = {
  /** Defaults to the configured OPENAI_API_KEY. */
  apiKey?: string;
  timeoutMs: number;
  maxRetries: number;
  /** Tests pass a fake; nothing else should. */
  fetch?: typeof fetch;
};

/** An official OpenAI SDK client. */
export function openAiClient(o: OpenAiClientOptions): OpenAI {
  return new OpenAI({ apiKey: o.apiKey ?? credentialFor('openai'), timeout: o.timeoutMs, maxRetries: o.maxRetries, ...(o.fetch ? { fetch: o.fetch } : {}) });
}

/** The AI SDK's OpenAI provider, for the multi-provider adapter (src/server/llm/sdk-provider.ts). */
export function openAiSdkProvider(apiKey: string) {
  return createOpenAI({ apiKey });
}

/** Throws when OPENAI_API_KEY is not configured, so a paid run can refuse before it starts. */
export function assertOpenAiConfigured(): void {
  credentialFor('openai');
}

export type EmbeddingsRequest = { model: string; input: readonly string[]; dimensions: number };
export type EmbeddingsResult = { vectors: number[][]; model: string; promptTokens: number };

export class OpenAiRequestError extends Error {
  readonly status: number | null;
  constructor(message: string, status: number | null) { super(message); this.name = 'OpenAiRequestError'; this.status = status; }
}

/**
 * Embeddings at the reduced dimension requested from the API itself (no local truncation), in input order.
 * Errors keep only the HTTP status and OpenAI's error type and code: its messages can echo part of the key.
 */
export async function createEmbeddings(req: EmbeddingsRequest, o: Partial<OpenAiClientOptions> = {}): Promise<EmbeddingsResult> {
  const client = openAiClient({ apiKey: o.apiKey, timeoutMs: o.timeoutMs ?? 60_000, maxRetries: o.maxRetries ?? 3, fetch: o.fetch });
  try {
    const r = await client.embeddings.create({ model: req.model, input: [...req.input], dimensions: req.dimensions, encoding_format: 'float' });
    return { vectors: [...r.data].sort((a, b) => a.index - b.index).map((d) => d.embedding), model: r.model, promptTokens: r.usage.prompt_tokens };
  } catch (e) {
    if (e instanceof OpenAI.APIError && e.status) throw new OpenAiRequestError(`OpenAI HTTP ${e.status} ${e.type ?? ''} ${e.code ?? ''}`.trim(), e.status);
    throw new OpenAiRequestError(`OpenAI request failed: ${(e as Error)?.name ?? 'error'}`, null);
  }
}

export function isProviderRateLimit(error: unknown): boolean {
  return error instanceof OpenAI.RateLimitError || (error as { status?: number })?.status === 429;
}

export function isProviderTimeout(error: unknown): boolean {
  return error instanceof OpenAI.APIConnectionTimeoutError || (error as { name?: string })?.name === 'AbortError' || /timeout|timed out/i.test((error as { message?: string })?.message ?? '');
}
