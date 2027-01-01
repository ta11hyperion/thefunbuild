/** Joins class names, skipping falsy values. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/** A copy of `obj` without the given keys. */
export function omit<T extends object, K extends keyof T>(obj: T, keys: readonly K[]): Omit<T, K> {
  const copy = { ...obj } as unknown as Record<string, unknown>;
  for (const key of keys) delete copy[key as string];
  return copy as unknown as Omit<T, K>;
}
