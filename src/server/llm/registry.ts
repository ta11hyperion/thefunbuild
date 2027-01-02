/** Server-only catalogue. Add an explicitly approved entry before routing a new model. */
export type LlmProvider = 'openai' | 'anthropic' | 'google';
export type LlmCapability = 'structured' | 'streaming' | 'vision' | 'pdf' | 'webSearch';
export type ModelRegistration = {
  provider: LlmProvider;
  modelId: string;
  displayName: string;
  capabilities: readonly LlmCapability[];
  /** Published paid-tier USD prices per million tokens. Omit if not verified. */
  paidPricing?: { input: number; cachedInput?: number; output: number };
};

// Model IDs verified against the vendors' model catalogues (GPT-6.2 Sol updated Dec 2026).
// These entries are *eligible*, not guarantees that this API account has access.
export const MODEL_REGISTRY = {
  'openai-sol': { provider: 'openai', modelId: 'gpt-6.2-sol', displayName: 'GPT-6.2 Sol', capabilities: ['structured', 'streaming', 'vision', 'webSearch'], paidPricing: { input: 2, cachedInput: 0.1, output: 10 } },
  'openai-sol-5.6': { provider: 'openai', modelId: 'gpt-5.6-sol', displayName: 'GPT-5.6 Sol (legacy)', capabilities: ['structured', 'streaming', 'vision'] },
  'openai-legacy': { provider: 'openai', modelId: 'gpt-5.6-luna', displayName: 'GPT 5.6 Luna (existing)', capabilities: ['structured', 'streaming', 'vision', 'pdf', 'webSearch'], paidPricing: { input: 0.2, cachedInput: 0.02, output: 1.2 } },
  'openai-luna': { provider: 'openai', modelId: 'gpt-6-luna', displayName: 'GPT-6 Luna', capabilities: ['structured', 'streaming', 'vision', 'pdf', 'webSearch'], paidPricing: { input: 0.1, cachedInput: 0.01, output: 0.5 } },
  'claude-sonnet': { provider: 'anthropic', modelId: 'claude-sonnet-5-5', displayName: 'Claude Sonnet 5.5', capabilities: ['structured', 'streaming', 'vision', 'pdf'], paidPricing: { input: 2, output: 10 } },
  'claude-haiku': { provider: 'anthropic', modelId: 'claude-haiku-5-5', displayName: 'Claude Haiku 5.5', capabilities: ['structured', 'streaming', 'vision', 'pdf'] },
  'gemini-flash': { provider: 'google', modelId: 'gemini-3.8-flash', displayName: 'Gemini 3.8 Flash', capabilities: ['structured', 'streaming', 'vision', 'pdf'] },
  'gemini-flash-lite': { provider: 'google', modelId: 'gemini-3.1-flash-lite', displayName: 'Gemini 3.1 Flash-Lite', capabilities: ['structured', 'streaming', 'vision', 'pdf'] },
  'gemini-2.5-flash': { provider: 'google', modelId: 'gemini-2.5-flash', displayName: 'Gemini 2.5 Flash', capabilities: ['structured', 'streaming', 'vision', 'pdf', 'webSearch'] },
} as const satisfies Record<string, ModelRegistration>;

export type ModelAlias = keyof typeof MODEL_REGISTRY;
export function isModelAlias(value: string): value is ModelAlias {
  return Object.prototype.hasOwnProperty.call(MODEL_REGISTRY, value);
}
export function findModelAlias(modelId: string): ModelAlias | null {
  return (Object.keys(MODEL_REGISTRY) as ModelAlias[]).find((key) => MODEL_REGISTRY[key].modelId === modelId) ?? null;
}
