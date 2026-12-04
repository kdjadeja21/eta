export function rankByFrequency(values: Array<string | undefined>): string[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([value]) => value);
}

export function mergeOptions(ranked: string[], fallback: string[]): string[] {
  const seen = new Set(ranked);
  return [...ranked, ...fallback.filter((value) => !seen.has(value))];
}
