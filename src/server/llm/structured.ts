// Structured model calls: one interface for every provider. OpenAI models go through the Responses API (via the one
// OpenAI module, ./openai.ts); the others through the AI SDK adapter (./sdk-provider.ts). Tests replace the provider
// with a fake, so the normal test suite never reaches a paid API.
import { openAiClient, type OpenAI } from './openai';
import { credentialFor, selectModel, type LlmTask } from './routing';
import { MODEL_REGISTRY, type ModelAlias, type LlmProvider } from './registry';
import { aiSdkStructured } from './sdk-provider';
import { responsesPrompt, responsesReasoningEffort } from './responses-compat';

/** Which model to call and with which key; the architect's configuration has this shape. */
export type LlmCallConfig = { apiKey: string; model: string; provider?: LlmProvider };

export type HistoryMessage = { role: 'user' | 'assistant'; content: string };

// A single structured call (strict JSON schema), used by the architect, the Pascal pilot's architectural bridge and by
// Luna Chat. Streams so the time to the first output token can be measured (and, with `onDelta`, so the caller can
// show text as it arrives); usage includes reasoning and cached tokens. `parts` carries images and documents the
// family attached, beside the text input.
export type InputPart = { type: 'input_image'; imageUrl: string; detail?: 'low' | 'high' | 'auto' } | { type: 'input_file'; filename: string; fileDataBase64: string; mime: string };
export type StructuredCall = {
  instructions: string;
  input: string;
  schemaName: string;
  schema: Record<string, unknown>;
  /** Local architectural experiment: request plain text, not provider-enforced JSON schema. */
  unconstrainedJson?: boolean;
  maxOutputTokens: number;
  reasoningEffort?: 'none' | 'low' | 'medium' | 'high';
  /** Anthropic only: the native `output_config.effort`, with native structured output (`output_config.format`). Set only by
   *  callers that want it; other callers keep the provider's defaults. */
  effort?: 'low' | 'medium' | 'high';
  timeoutMs?: number;
  parts?: InputPart[];
  onDelta?: (text: string) => void;
  signal?: AbortSignal;
  /** Logical operation for model routing. Preserves the old provider signature. */
  task?: LlmTask;
  /** Earlier messages, sent before `input` (the final user message). */
  history?: HistoryMessage[];
  /** Retries the OpenAI SDK makes itself. Default 0: Pascal/turn orchestration owns retries. */
  maxRetries?: number;
};

function toContent(input: string, parts: InputPart[] | undefined): string | OpenAI.Responses.ResponseInputContent[] {
  if (!parts?.length) return input;
  const content: OpenAI.Responses.ResponseInputContent[] = [{ type: 'input_text', text: input }];
  for (const part of parts) {
    if (part.type === 'input_image') content.push({ type: 'input_image', image_url: part.imageUrl, detail: part.detail ?? 'auto' });
    else content.push({ type: 'input_file', filename: part.filename, file_data: `data:${part.mime};base64,${part.fileDataBase64}` });
  }
  return content;
}
export type StructuredResult = {
  value: unknown;
  raw: string;
  usage: { inputTokens: number; cachedInputTokens: number; outputTokens: number; reasoningTokens: number };
  firstTokenMs: number | null;
  totalMs: number;
  status: string;
  provider?: 'openai' | 'anthropic' | 'google';
  model?: string;
  /** The SDK's finish reason, when the adapter reports one (AI SDK path). */
  finishReason?: string;
};
export type StructuredProvider = (config: LlmCallConfig, call: StructuredCall) => Promise<StructuredResult>;

export const openAiStructured: StructuredProvider = async (config, call) => {
  const client = openAiClient({ apiKey: config.apiKey, timeoutMs: call.timeoutMs ?? 120_000, maxRetries: call.maxRetries ?? 0 });
  const started = performance.now();
  let firstTokenMs: number | null = null;
  const effort = responsesReasoningEffort(config.model, call.reasoningEffort);
  const prompt = responsesPrompt(config.model, call.instructions, [...(call.history ?? []).map((m) => ({ role: m.role, content: m.content })), { role: 'user' as const, content: toContent(call.input, call.parts) }]);
  const stream = await client.responses.create(
    {
      model: config.model,
      ...prompt,
      ...(call.unconstrainedJson ? {} : {text: { format: { type: 'json_schema' as const, name: call.schemaName, schema: call.schema, strict: true } }}),
      max_output_tokens: call.maxOutputTokens,
      ...(effort ? { reasoning: { effort } } : {}),
      store: false,
      stream: true,
    },
    call.signal ? { signal: call.signal } : undefined,
  );
  let raw = '';
  const done: { response: OpenAI.Responses.Response | null } = { response: null };
  for await (const event of stream) {
    if (event.type === 'response.output_text.delta') {
      if (firstTokenMs === null) firstTokenMs = performance.now() - started;
      raw += event.delta;
      call.onDelta?.(event.delta);
    } else if (event.type === 'response.completed' || event.type === 'response.incomplete' || event.type === 'response.failed') {
      done.response = event.response;
    }
  }
  const final = done.response;
  const u = final?.usage;
  let value: unknown = null;
  try {
    value = JSON.parse(raw);
  } catch {
    value = null;
  }
  return {
    value,
    raw,
    usage: {
      inputTokens: u?.input_tokens ?? 0,
      cachedInputTokens: u?.input_tokens_details?.cached_tokens ?? 0,
      outputTokens: u?.output_tokens ?? 0,
      reasoningTokens: u?.output_tokens_details?.reasoning_tokens ?? 0,
    },
    firstTokenMs,
    totalMs: performance.now() - started,
    status: final?.status ?? 'unknown',
    provider: 'openai', model: config.model,
  };
};

/** Provider routing is resolved per operation, so a Luna turn can use different providers
 * for routing, dialogue, and Pascal while test overrides still intercept every request. */
export const routedStructured: StructuredProvider = async (config, call) => {
  const selected = selectModel(call.task ?? 'luna.conversation', config.model);
  if (selected.provider === 'openai') {
    return openAiStructured({
      ...config, provider: 'openai', model: selected.modelId,
      apiKey: selected.modelId === config.model && (config.provider ?? 'openai') === 'openai'
        ? config.apiKey : credentialFor('openai'),
    }, call);
  }
  return aiSdkStructured(selected, call);
};

let structuredOverride: StructuredProvider | undefined;
export function setStructuredProviderForTests(provider: StructuredProvider | undefined): void {
  structuredOverride = provider;
}
export function getStructuredProvider(): StructuredProvider {
  return structuredOverride ?? routedStructured;
}

/** Explicit user-selected, registered model for concept exploration (no environment task override). */
export async function selectedStructured(alias: ModelAlias, call: StructuredCall): Promise<StructuredResult> {
  const r=MODEL_REGISTRY[alias], config={model:r.modelId,provider:r.provider,apiKey:credentialFor(r.provider)};
  if(structuredOverride) return structuredOverride(config,call);
  return r.provider==='openai' ? openAiStructured(config,call) : aiSdkStructured({alias,provider:r.provider,modelId:r.modelId},call);
}
