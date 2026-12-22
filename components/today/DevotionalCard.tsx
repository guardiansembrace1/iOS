"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { card, eyebrow, primary } from "@/components/devotional/styles";
import { loadDevotionalDay, VERSE_TIMES } from "@/lib/devotionals";
import { useDevotional } from "@/lib/useDevotional";

/** Today's devotional lesson and the next verse, or an invitation to start one. */
export default function DevotionalCard() {
  const { progress } = useDevotional();
  const [title, setTitle] = useState<{ key: string; text: string } | null>(null);
  const key = progress ? `${progress.plan.id}/${progress.today}` : null;

  useEffect(() => {
    if (!progress) return;
    const k = `${progress.plan.id}/${progress.today}`;
    loadDevotionalDay(progress.plan.id, progress.today)
      .then((day) => setTitle({ key: k, text: day.title }))
      .catch(() => {});
  }, [progress?.plan.id, progress?.today]); // eslint-disable-line react-hooks/exhaustive-deps -- progress is rebuilt each render

  if (!progress) {
    return (
      <section className={`${card} mb-4 text-center`}>
        <h2 className="mb-1 font-semibold text-[var(--color-ink)]">A daily devotional</h2>
        <p className="mb-4 text-sm text-[var(--color-ink-muted)]">
          A lesson each morning, and five verses through the day to read and ask about.
        </p>
        <Link href="/plans" className={primary}>
          Choose a devotional
        </Link>
      </section>
    );
  }

  const hour = new Date().getHours();
  const next = VERSE_TIMES.find((t) => t.hour > hour);
  const href = `/devotional?plan=${progress.plan.id}&day=${progress.today}`;

  return (
    <Link href={href} className={`${card} mb-4 flex items-center justify-between gap-3`}>
      <div className="min-w-0">
        <p className={`${eyebrow} mb-1`}>
          {progress.plan.title} · Day {progress.today}
        </p>
        <p className="font-[family-name:var(--font-heading)] text-lg leading-snug text-[var(--color-ink)]">
          {title?.key === key ? title.text : " "}
        </p>
        <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
          {progress.plan.kind === "study"
            ? "Today's study"
            : next
              ? `Next verse at ${next.label.toLowerCase()}`
              : "That's all five verses for today"}
        </p>
      </div>
      <ChevronRight size={20} className="shrink-0 text-[var(--color-ink-muted)]" aria-hidden />
    </Link>
  );
}
