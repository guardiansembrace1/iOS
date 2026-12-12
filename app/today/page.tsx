"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Bookmark, Share2 } from "lucide-react";
import PlanCard from "@/components/today/PlanCard";
import { useSavedVerses } from "@/lib/saved-verses";
import { shareVerse } from "@/lib/share";
import { pickVerse, type Verse } from "@/lib/verses";

const card = "bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] shadow-sm p-5";
const chip =
  "flex min-h-11 items-center gap-1.5 text-xs px-3.5 rounded-full bg-[var(--color-card-muted)] text-[var(--color-ink)] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";

function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}

export default function TodayPage() {
  const pathname = usePathname();
  const [verse, setVerse] = useState<Verse | null>(null);
  const [dateLabel, setDateLabel] = useState("");
  const [greeting, setGreeting] = useState("Welcome");
  const { saved, isSaved, toggle } = useSavedVerses();
  const verseSaved = verse !== null && isSaved(verse.ref);

  // New verse on first load and every time this tab is opened again.
  // Date and verse are set in an effect (not during render) so the server
  // and browser HTML always match.
  useEffect(() => {
    const now = new Date();
    setVerse(pickVerse());
    setGreeting(greetingFor(now.getHours()));
    setDateLabel(
      now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })
    );
  }, [pathname]);

  return (
    <div className="p-5 pb-10">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-[family-name:var(--font-heading)] text-[28px] leading-tight text-[var(--color-ink)] mb-1">
          {greeting}
        </h1>
        <Link href="/saved" aria-label={`Saved verses (${saved.length})`} className={chip}>
          <Bookmark size={16} fill={saved.length > 0 ? "var(--color-gold)" : "none"} aria-hidden />
          {saved.length > 0 ? saved.length : "Saved"}
        </Link>
      </div>
      <p className="text-sm text-[var(--color-ink-muted)] mb-5 min-h-5">{dateLabel}</p>

      <div className={`${card} mb-4`}>
        <p className="text-[11px] font-semibold text-[var(--color-gold)] uppercase tracking-wider mb-3">
          Verse of the day
        </p>

        {verse ? (
          <>
            <p className="font-[family-name:var(--font-heading)] text-xl leading-relaxed text-[var(--color-ink)] mb-3">
              {verse.text}
            </p>
            <p className="text-sm text-[var(--color-ink-muted)] mb-4">{verse.ref} · King James Version</p>
          </>
        ) : (
          <div className="animate-pulse space-y-2 mb-4">
            <div className="h-5 bg-[var(--color-card-muted)] rounded" />
            <div className="h-5 bg-[var(--color-card-muted)] rounded w-4/5" />
          </div>
        )}

        {verse && (
          <div className="flex flex-wrap gap-2">
            <Link href={`/bible?ref=${encodeURIComponent(verse.ref)}`} className={chip}>
              <BookOpen size={14} aria-hidden /> Read chapter
            </Link>
            <button type="button" onClick={() => toggle(verse)} className={chip}>
              <Bookmark size={14} fill={verseSaved ? "var(--color-gold)" : "none"} aria-hidden />
              {verseSaved ? "Saved" : "Save"}
            </button>
            <button type="button" onClick={() => shareVerse(verse)} className={chip}>
              <Share2 size={14} aria-hidden /> Share
            </button>
          </div>
        )}
      </div>

      <PlanCard />
    </div>
  );
}
