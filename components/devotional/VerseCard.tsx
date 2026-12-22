"use client";
import Link from "next/link";
import { BookOpen, Sparkles } from "lucide-react";
import { readerRefFor, type DayVerse } from "@/lib/devotionals";
import { card, chip, eyebrow } from "./styles";
import { useKjvText } from "@/components/bible/useKjvText";

interface VerseCardProps {
  verse: DayVerse;
  /** "9am", "Noon"… when this verse has a reminder time. */
  time: string | null;
  highlighted: boolean;
  onAsk: (ref: string) => void;
}

/** One of the day's verses: the KJV text, the ministry's bridge, and what to do next. */
export default function VerseCard({ verse, time, highlighted, onAsk }: VerseCardProps) {
  const kjv = useKjvText(verse.ref);

  return (
    <li
      id={`verse-${verse.ref}`}
      className={`${card} ${highlighted ? "ring-2 ring-[var(--color-gold)]" : ""}`}
    >
      <p className={`${eyebrow} mb-2`}>
        {[time, verse.label].filter(Boolean).join(" · ") || "Supporting verse"}
      </p>
      <h3 className="mb-2 font-semibold text-[var(--color-ink)]">{verse.ref}</h3>

      {kjv.status === "loading" && (
        <div className="mb-3 animate-pulse space-y-2" aria-hidden>
          <div className="h-4 rounded bg-[var(--color-card-muted)]" />
          <div className="h-4 w-4/5 rounded bg-[var(--color-card-muted)]" />
        </div>
      )}
      {kjv.status === "ready" && (
        <p className="mb-3 font-[family-name:var(--font-heading)] text-lg leading-relaxed text-[var(--color-ink)]">
          {kjv.text}
        </p>
      )}

      {verse.bridge && (
        <p className="mb-4 text-sm leading-relaxed text-[var(--color-ink-muted)]">{verse.bridge}</p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onAsk(verse.ref)} className={chip}>
          <Sparkles size={14} aria-hidden /> Ask about this
        </button>
        <Link href={`/bible?ref=${encodeURIComponent(readerRefFor(verse.ref))}`} className={chip}>
          <BookOpen size={14} aria-hidden /> Open the chapter
        </Link>
      </div>
    </li>
  );
}
