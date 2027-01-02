// Research calls: the model runs OpenAI's web search tool and returns a cited brief, through the one OpenAI module.
import { openAiClient, type OpenAI } from './openai';
import { credentialFor, selectModel } from './routing';
import type { LlmCallConfig } from './structured';
import { responsesPrompt } from './responses-compat';

// A research call: the model runs the provider's web search tool and writes a cited brief. The citations come back
// as URL annotations with the span of text each one supports, and the searches with the pages they consulted, so
// nothing in the evidence is the model's say-so alone. Plain text output (structured output and the search tool
// do not combine reliably); the brief is parsed by the caller.
export type ResearchCall = {
  instructions: string;
  input: string;
  maxOutputTokens: number;
  timeoutMs?: number;
  searchContextSize?: 'low' | 'medium' | 'high';
  userLocation?: { country?: string; region?: string; city?: string } | null;
  /** Restricts the search to these hosts (the approved-source registry); at most twenty. */
  allowedDomains?: string[];
  signal?: AbortSignal;
};
export type ResearchCitation = { url: string; title: string; startIndex: number; endIndex: number };
export type ResearchResult = {
  text: string;
  citations: ResearchCitation[];
  /** Each search the tool ran: its queries and the pages it consulted. */
  searches: { queries: string[]; sources: string[]; status: string }[];
  usage: { inputTokens: number; cachedInputTokens: number; outputTokens: number; reasoningTokens: number };
  totalMs: number;
  status: string;
};
export type ResearchProvider = (config: LlmCallConfig, call: ResearchCall) => Promise<ResearchResult>;

export const openAiResearch: ResearchProvider = async (config, call) => {
  // Citation integrity is coupled to the OpenAI Responses API. Do not silently route
  // this call to other providers until an equivalent evidence adapter exists.
  const selected = selectModel('luna.webResearch', config.model);
  const apiKey = selected.modelId === config.model && (config.provider ?? 'openai') === 'openai' ? config.apiKey : credentialFor('openai');
  const client = openAiClient({ apiKey, timeoutMs: call.timeoutMs ?? 60_000, maxRetries: 0 });
  const started = performance.now();
  const tool: OpenAI.Responses.WebSearchTool = {
    type: 'web_search',
    search_context_size: call.searchContextSize ?? 'medium',
    ...(call.userLocation ? { user_location: { type: 'approximate', ...call.userLocation } } : {}),
    ...(call.allowedDomains?.length ? { filters: { allowed_domains: call.allowedDomains.slice(0, 20) } } : {}),
  };
  const response = await client.responses.create(
    {
      model: selected.modelId,
      ...responsesPrompt(selected.modelId, call.instructions, [{ role: 'user' as const, content: call.input }]),
      tools: [tool],
      include: ['web_search_call.action.sources'],
      reasoning: { effort: 'low' },
      max_output_tokens: call.maxOutputTokens,
      store: false,
    },
    call.signal ? { signal: call.signal } : undefined,
  );
  let text = '';
  const citations: ResearchCitation[] = [];
  const searches: ResearchResult['searches'] = [];
  for (const item of response.output) {
    if (item.type === 'web_search_call') {
      const action = item.action as { type?: string; query?: string; queries?: string[]; sources?: { url?: string }[] } | undefined;
      const queries = action?.queries?.length ? action.queries : action?.query ? [action.query] : [];
      searches.push({ queries, sources: (action?.sources ?? []).map((s) => s.url ?? '').filter(Boolean), status: item.status ?? 'unknown' });
    } else if (item.type === 'message') {
      for (const part of item.content) {
        if (part.type !== 'output_text') continue;
        const offset = text.length;
        text += part.text;
        for (const a of part.annotations ?? []) {
          if (a.type === 'url_citation') citations.push({ url: a.url, title: a.title, startIndex: offset + a.start_index, endIndex: offset + a.end_index });
        }
      }
    }
  }
  const u = response.usage;
  return {
    text,
    citations,
    searches,
    usage: { inputTokens: u?.input_tokens ?? 0, cachedInputTokens: u?.input_tokens_details?.cached_tokens ?? 0, outputTokens: u?.output_tokens ?? 0, reasoningTokens: u?.output_tokens_details?.reasoning_tokens ?? 0 },
    totalMs: performance.now() - started,
    status: response.status ?? 'unknown',
  };
};

let researchOverride: ResearchProvider | undefined;
export function setResearchProviderForTests(provider: ResearchProvider | undefined): void {
  researchOverride = provider;
}
export function getResearchProvider(): ResearchProvider {
  return researchOverride ?? openAiResearch;
}
