import type { Verse } from "@/lib/bible";

interface ChapterTextProps {
  verses: Verse[];
  className: string;
  /** Verses to mark after following a reference. */
  highlight?: { start: number; end: number };
  /** The verse being read aloud right now. */
  reading?: number | null;
  /** Numbers of verses that are saved or have a note. */
  marked: Set<number>;
  onSelect: (verse: Verse) => void;
}

export default function ChapterText({
  verses,
  className,
  highlight,
  reading = null,
  marked,
  onSelect,
}: ChapterTextProps) {
  function background(number: number): string {
    if (number === reading) return "rounded bg-[var(--color-gold)]/35";
    if (highlight && number >= highlight.start && number <= highlight.end) {
      return "rounded bg-[var(--color-gold)]/20";
    }
    return marked.has(number) ? "rounded bg-[var(--color-card-muted)] px-0.5" : "";
  }

  return (
    <p className={`font-[family-name:var(--font-heading)] text-[var(--color-ink)] ${className}`}>
      {verses.map((verse) => (
        <span key={verse.number}>
          {verse.paragraph && verse.number !== 1 && <span className="block h-4" aria-hidden />}
          <span
            id={`verse-${verse.number}`}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(verse)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(verse);
              }
            }}
            className={`cursor-pointer ${background(verse.number)}`}
          >
            <sup className="font-sans text-xs font-semibold text-[var(--color-gold)]">
              {verse.number}
            </sup>{" "}
            {verse.segments.map((segment, i) =>
              segment.italic ? (
                <em key={i} className="italic">
                  {segment.text}
                </em>
              ) : (
                <span key={i}>{segment.text}</span>
              )
            )}
          </span>{" "}
        </span>
      ))}
    </p>
  );
}
