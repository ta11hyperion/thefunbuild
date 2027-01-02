import { findModelAlias, isModelAlias, MODEL_REGISTRY, type LlmCapability, type LlmProvider, type ModelAlias } from './registry';

export type LlmTask =
  | 'architect.reply'
  | 'luna.conversation'
  | 'luna.researchRouter'
  | 'luna.summary'
  | 'luna.webResearch'
  | 'architecture.reasoning'
  | 'pascal.commands'
  | 'studio.interaction'
  | 'vision.analysis'
  | 'knowledge.cloudGeneration'
  | 'knowledge.grounding';

/** Tasks are mapped to registered models, never to arbitrary client-supplied IDs. */
const TASK_ENV: Record<LlmTask, string> = {
  'architect.reply': 'TFB_LLM_ARCHITECT_REPLY',
  'luna.conversation': 'TFB_LLM_LUNA_CONVERSATION',
  'luna.researchRouter': 'TFB_LLM_RESEARCH_ROUTER',
  'luna.summary': 'TFB_LLM_SUMMARY',
  'luna.webResearch': 'TFB_LLM_WEB_RESEARCH',
  'architecture.reasoning': 'TFB_LLM_ARCHITECTURE_REASONING',
  'pascal.commands': 'TFB_LLM_PASCAL_COMMANDS',
  'studio.interaction': 'TFB_LLM_STUDIO_INTERACTION',
  'vision.analysis': 'TFB_LLM_VISION_ANALYSIS',
  'knowledge.cloudGeneration': 'TFB_LLM_KB_CLOUD_GENERATION',
  'knowledge.grounding': 'TFB_LLM_KB_GROUNDING',
};

const TASK_CAPABILITY: Record<LlmTask, LlmCapability> = {
  'architect.reply': 'structured',
  'luna.conversation': 'structured',
  'luna.researchRouter': 'structured',
  'luna.summary': 'structured',
  'luna.webResearch': 'webSearch',
  'architecture.reasoning': 'structured',
  'pascal.commands': 'structured',
  'studio.interaction': 'structured',
  'vision.analysis': 'vision',
  'knowledge.cloudGeneration': 'structured',
  'knowledge.grounding': 'structured',
};

export class ModelRoutingError extends Error {
  constructor(message: string) { super(message); this.name = 'ModelRoutingError'; }
}

export type ModelSelection = {
  alias: ModelAlias;
  modelId: string;
  provider: LlmProvider;
};

function checkedAlias(value: string, source: string): ModelAlias {
  if (!isModelAlias(value)) throw new ModelRoutingError(`${source} must name a registered model alias`);
  return value;
}

export function selectModel(task: LlmTask, defaultModel?: string, env: Record<string, string | undefined> = process.env): ModelSelection {
  // Research is deliberately pinned to an OpenAI-native, citation-preserving adapter.
  const selection = env[TASK_ENV[task]]?.trim()
    ?? (task === 'luna.webResearch' ? 'openai-legacy' : undefined)
    ?? env.TFB_LLM_DEFAULT?.trim()
    ?? (defaultModel ? (isModelAlias(defaultModel) ? defaultModel : findModelAlias(defaultModel)) : undefined)
    ?? (env.OPENAI_MODEL?.trim() ? findModelAlias(env.OPENAI_MODEL.trim()) : undefined);
  if (!selection) throw new ModelRoutingError('No registered default model is configured (set TFB_LLM_DEFAULT or OPENAI_MODEL)');
  const alias = checkedAlias(selection, TASK_ENV[task]);
  const registration = MODEL_REGISTRY[alias];
  if (!(registration.capabilities as readonly string[]).includes(TASK_CAPABILITY[task])) {
    throw new ModelRoutingError(`Model ${alias} does not support the ${TASK_CAPABILITY[task]} capability required by ${task}`);
  }
  if (task === 'luna.webResearch' && registration.provider !== 'openai') {
    throw new ModelRoutingError('Web research must use an OpenAI registry entry to preserve source citation handling');
  }
  return { alias, modelId: registration.modelId, provider: registration.provider };
}

const KEY_ENV: Record<LlmProvider, string> = {
  openai: 'OPENAI_API_KEY', anthropic: 'ANTHROPIC_API_KEY', google: 'GOOGLE_GENERATIVE_AI_API_KEY',
};

/** Only the provider selected for this task requires a key. Never expose the key in errors. */
export function credentialFor(provider: LlmProvider, env: Record<string, string | undefined> = process.env): string {
  const key = env[KEY_ENV[provider]]?.trim();
  if (!key) throw new ModelRoutingError(`${KEY_ENV[provider]} is not configured`);
  return key;
}

export function taskEnvironmentKey(task: LlmTask): string { return TASK_ENV[task]; }
