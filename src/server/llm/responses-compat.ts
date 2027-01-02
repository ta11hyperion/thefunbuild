// Keep model-specific Responses API compatibility at the provider boundary.
// GPT-6.2 appends top-level instructions after input; use a developer prefix instead.
// https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.2-astra
function isGpt62(model: string): boolean {
  return /^gpt-6\.2-(sol|astra)(?:-|$)/.test(model);
}

type Effort = 'none' | 'low' | 'medium' | 'high';
export function responsesReasoningEffort(model: string, effort?: Effort): Effort | undefined {
  if (!isGpt62(model)) return effort;
  return effort === 'none' ? 'low' : effort ?? 'medium';
}

export function responsesPrompt<T>(model: string, instructions: string, input: T[]) {
  if (!isGpt62(model)) return { instructions, input };
  const developer = { role: 'developer' as const, content: instructions };
  return { input: [developer, ...input] };
}
