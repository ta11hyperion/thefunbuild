// The app's one LLM API: chat (structured calls), web research and embeddings, for every component (the architect,
// Luna, Pascal, the Spaces knowledge module, scripts). Model choice is per task (./routing.ts, over the registry);
// OpenAI is reached only through ./openai.ts, other providers through ./sdk-provider.ts. Code outside this folder
// imports only from here (tests/llm-boundaries.test.ts). Nothing here runs at import time.
export { MODEL_REGISTRY, findModelAlias, isModelAlias } from './registry';
export type { LlmCapability, LlmProvider, ModelAlias, ModelRegistration } from './registry';
export { ModelRoutingError, credentialFor, selectModel, taskEnvironmentKey } from './routing';
export type { LlmTask, ModelSelection } from './routing';
export { getStructuredProvider, openAiStructured, routedStructured, setStructuredProviderForTests } from './structured';
export { selectedStructured } from './structured';
export { generateConceptImage } from './concept-image';
export type { ConceptImageReference } from './concept-image';
export type { HistoryMessage, InputPart, LlmCallConfig, StructuredCall, StructuredProvider, StructuredResult } from './structured';
export { getResearchProvider, openAiResearch, setResearchProviderForTests } from './research';
export type { ResearchCall, ResearchCitation, ResearchProvider, ResearchResult } from './research';
export { OpenAiRequestError, assertOpenAiConfigured, createEmbeddings, isProviderRateLimit, isProviderTimeout, openAiClient, toFile } from './openai';
export type { EmbeddingsRequest, EmbeddingsResult, OpenAI, OpenAiClientOptions } from './openai';
