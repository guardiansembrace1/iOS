"use client";
import Link from "next/link";
import { Bookmark, BookOpen, Share2, Trash2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { useSavedVerses } from "@/lib/saved-verses";
import { shareVerse } from "@/lib/share";

const pill =
  "flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";

export default function SavedPage() {
  const { saved, toggle } = useSavedVerses();

  return (
    <div className="p-5 pb-10">
      <PageHeader
        title="Saved verses"
        subtitle="Kept on this device."
        back={{ href: "/today", label: "Today" }}
      />

      {saved.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 text-center">
          <Bookmark size={24} color="var(--color-gold)" className="mx-auto mb-3" aria-hidden />
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
            Nothing saved yet. Tap Save under the verse of the day, or tap any verse in the Bible.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {saved.map((verse) => (
            <li
              key={verse.ref}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm"
            >
              <p className="mb-2 font-[family-name:var(--font-heading)] leading-relaxed text-[var(--color-ink)]">
                {verse.text}
              </p>
              <p className="mb-2 text-sm text-[var(--color-ink-muted)]">{verse.ref}</p>
              <div className="flex items-center gap-2">
                <Link
                  href={`/bible?ref=${encodeURIComponent(verse.ref)}`}
                  className={`${pill} bg-[var(--color-card-muted)] px-4 text-[var(--color-ink)]`}
                >
                  <BookOpen size={14} aria-hidden /> Read chapter
                </Link>
                <button
                  type="button"
                  onClick={() => shareVerse(verse)}
                  aria-label={`Share ${verse.ref}`}
                  className={`${pill} text-[var(--color-ink)]`}
                >
                  <Share2 size={17} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => toggle(verse)}
                  aria-label={`Remove ${verse.ref}`}
                  className={`${pill} ml-auto text-[var(--color-ink-muted)]`}
                >
                  <Trash2 size={17} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
