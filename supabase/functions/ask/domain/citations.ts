import type { Citation, Passage } from "./types.ts";

// [1], [1, 2] or [1][2], with any space before it.
const MARKERS = /\s*((?:\[\d+(?:\s*,\s*\d+)*\]\s*)+)/g;

export interface CitedText {
  text: string;
  citations: Citation[];
}

/**
 * Replaces the model's numbered markers with real references.
 *
 * The model only ever chooses numbers; the references come from the passages
 * themselves. A number that matches no passage is dropped, so a citation
 * cannot be invented.
 */
export function resolveCitations(
  draft: string,
  passages: Passage[],
  { namePools }: { namePools: boolean }
): CitedText {
  const cited = new Set<Passage>();

  const text = draft.replace(MARKERS, (match: string) => {
    const numbers = [...match.matchAll(/\d+/g)].map(([n]) => Number(n));
    const found = [...new Set(numbers)].flatMap((n) => passages[n - 1] ?? []);
    const trailing = /\s$/.test(match) ? " " : "";
    if (found.length === 0) return trailing;

    found.forEach((passage) => cited.add(passage));
    const labels = found.map((p) => (namePools ? `${p.ref}, ${p.pool.name}` : p.ref));
    return ` (${labels.join("; ")})${trailing}`;
  });

  return {
    text: text.trim(),
    citations: [...cited].map(({ ref, pool }) => ({
      ref,
      pool: pool.slug,
      poolName: pool.name,
    })),
  };
}
