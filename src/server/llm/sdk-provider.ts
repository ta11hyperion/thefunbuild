/** AI SDK provider adapter. This file is loaded only for a selected SDK-backed model. */
import { createProviderRegistry, jsonSchema, Output, streamText } from 'ai';
import { openAiSdkProvider } from './openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { credentialFor, type ModelSelection } from './routing';
import type { StructuredCall, StructuredResult } from './structured';

function providerRegistry(selection: ModelSelection, key: string) {
  // Explicit keys allow the same adapter to run under next dev and Vercel server functions.
  return createProviderRegistry({
    openai: openAiSdkProvider(selection.provider === 'openai' ? key : ''),
    anthropic: createAnthropic({ apiKey: selection.provider === 'anthropic' ? key : '' }),
    google: createGoogleGenerativeAI({ apiKey: selection.provider === 'google' ? key : '' }),
  });
}

/** Image URLs can be HTTPS URLs or data: URIs. Documents use binary PDF input. */
function messageContent(call: StructuredCall) {
  if (!call.parts?.length) return undefined;
  const content: ({ type: 'text'; text: string } | { type: 'image'; image: URL | Uint8Array } | { type: 'file'; data: Uint8Array; mediaType: string; filename: string })[] = [
    { type: 'text', text: call.input },
  ];
  for (const p of call.parts) {
    if (p.type === 'input_image') {
      if (!/^(https:\/\/|data:image\/)/i.test(p.imageUrl)) throw new Error('Unsupported image URL');
      content.push({ type: 'image', image: new URL(p.imageUrl) });
    } else {
      if (p.mime !== 'application/pdf') throw new Error('Only PDF documents are supported by the multi-provider adapter');
      content.push({ type: 'file', data: new Uint8Array(Buffer.from(p.fileDataBase64, 'base64')), mediaType: p.mime, filename: p.filename });
    }
  }
  return content;
}

/** Maintains the old raw-JSON text delta contract while validating the complete object through AI SDK. */
export async function aiSdkStructured(selection: ModelSelection, call: StructuredCall): Promise<StructuredResult> {
  const key = credentialFor(selection.provider);
  const model = providerRegistry(selection, key).languageModel(`${selection.provider}:${selection.modelId}`);
  const started = performance.now();
  let firstTokenMs: number | null = null;
  let raw = '';
  let streamError: unknown;
  const content = messageContent(call);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), call.timeoutMs ?? 120_000);
  const abortListener = () => controller.abort();
  if (call.signal?.aborted) controller.abort();
  call.signal?.addEventListener('abort', abortListener, { once: true });
  try {
    const result = streamText({
      model,
      system: call.instructions,
      ...(call.history?.length
        ? { messages: [...call.history.map((m) => ({ role: m.role, content: m.content })), { role: 'user' as const, content: content ?? call.input }] }
        : content ? { messages: [{ role: 'user' as const, content }] } : { prompt: call.input }),
      ...(call.unconstrainedJson ? {} : {output: Output.object({ schema: jsonSchema(call.schema as Parameters<typeof jsonSchema>[0]), name: call.schemaName })}),
      maxOutputTokens: call.maxOutputTokens,
      maxRetries: 0, // Pascal/turn orchestration already owns retries.
      // The caller's reasoning effort, as Gemini's thinking level. Gemini's thinking counts against maxOutputTokens, and
      // left at its default (high) it can use up the budget and cut the JSON off.
      ...(selection.provider === 'google' && call.reasoningEffort
        ? { providerOptions: { google: { thinkingConfig: { thinkingLevel: call.reasoningEffort === 'none' ? 'minimal' : call.reasoningEffort } } } }
        : {}),
      // Anthropic effort only when the caller asks for it; native output_config.format, never a forced JSON tool (which
      // current Claude models reject).
      ...(selection.provider === 'anthropic' && call.effort
        ? { providerOptions: { anthropic: { effort: call.effort, structuredOutputMode: 'outputFormat' } } }
        : {}),
      abortSignal: controller.signal,
      onError: ({ error }) => { streamError = error; },
    });
    for await (const delta of result.textStream) {
      if (firstTokenMs === null) firstTokenMs = performance.now() - started;
      raw += delta;
      call.onDelta?.(delta);
    }
    if (streamError) throw streamError;
    // The finish reason first: a refusal or a cut-off must be reported as such, not as a schema failure of its JSON.
    const finishReason = await result.finishReason;
    if (finishReason === 'error' || finishReason === 'content-filter') throw Object.assign(new Error(`LLM generation did not complete (${finishReason})`), { name: finishReason === 'content-filter' ? 'LlmRefusal' : 'Error' });
    if (finishReason === 'length') throw Object.assign(new Error('LLM output reached max tokens'), { name: 'LlmTruncated' });
    // The SDK validates the complete JSON schema (partial stream chunks are never trusted).
    const value = call.unconstrainedJson ? null : await result.output;
    const usage = await result.usage;
    return {
      value, raw,
      usage: {
        inputTokens: usage.inputTokens ?? 0,
        cachedInputTokens: usage.inputTokenDetails?.cacheReadTokens ?? 0,
        outputTokens: usage.outputTokens ?? 0,
        reasoningTokens: usage.outputTokenDetails?.reasoningTokens ?? 0,
      },
      firstTokenMs, totalMs: performance.now() - started, status: 'completed',
      provider: selection.provider, model: selection.modelId, finishReason,
    };
  } catch (error) {
    // Why a structured answer failed (finish reason, sizes, token counts), never the content.
    const e = error as { name?: string; finishReason?: string; text?: string; usage?: { inputTokens?: number; outputTokens?: number; outputTokenDetails?: { reasoningTokens?: number } } };
    console.error('LLM structured call failed', { provider: selection.provider, model: selection.modelId, kind: e?.name ?? 'unknown', finishReason: e?.finishReason ?? null, rawChars: raw.length, textChars: e?.text?.length ?? null, outputTokens: e?.usage?.outputTokens ?? null, reasoningTokens: e?.usage?.outputTokenDetails?.reasoningTokens ?? null, maxOutputTokens: call.maxOutputTokens });
    throw error;
  } finally {
    clearTimeout(timeout);
    call.signal?.removeEventListener('abort', abortListener);
  }
}
