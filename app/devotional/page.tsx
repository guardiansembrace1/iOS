"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BellRing, ChevronLeft, ChevronRight } from "lucide-react";
import AskPanel from "@/components/ask/AskPanel";
import BottomSheet from "@/components/BottomSheet";
import PageHeader from "@/components/PageHeader";
import LessonSection from "@/components/devotional/LessonSection";
import ReminderToggle from "@/components/devotional/ReminderToggle";
import VerseCard from "@/components/devotional/VerseCard";
import { card, chip, eyebrow, primary } from "@/components/devotional/styles";
import {
  getDevotional,
  loadDevotionalDay,
  readerRefFor,
  VERSE_TIMES,
  type DevotionalDay,
  type DevotionalPlan,
} from "@/lib/devotionals";
import { refreshReminders } from "@/lib/reminders";
import { useDevotional } from "@/lib/useDevotional";

/** Starting points that show how to ask an AI good questions about a verse. */
const SUGGESTIONS = [
  "What does this verse mean?",
  "Where else does the Bible say this?",
  "How does this connect to Jesus?",
];

export default function DevotionalPage() {
  return (
    <Suspense>
      <DevotionalFromAddress />
    </Suspense>
  );
}

/** /devotional?plan=…&day=…&verse=… opens a day; without them, today's day of the plan under way. */
function DevotionalFromAddress() {
  const params = useSearchParams();
  const { progress } = useDevotional();
  const plan = getDevotional(params.get("plan")) ?? progress?.plan;

  if (!plan) {
    return (
      <div className="p-5">
        <PageHeader
          title="Daily devotional"
          back={{ href: "/today", label: "Today" }}
        />
        <section className={`${card} text-center`}>
          <p className="mb-4 text-sm text-[var(--color-ink-muted)]">
            Choose a devotional to begin.
          </p>
          <Link href="/plans" className={primary}>
            See devotionals
          </Link>
        </section>
      </div>
    );
  }

  const following = progress?.plan.id === plan.id;
  const requested = Number(params.get("day"));
  const day =
    Number.isInteger(requested) && requested >= 1 && requested <= plan.days
      ? requested
      : following
        ? progress.today
        : 1;
  const verse = Number(params.get("verse")) || null;

  return (
    <Devotional
      key={`${plan.id}/${day}`}
      plan={plan}
      day={day}
      isToday={following && progress.today === day}
      highlightVerse={verse}
    />
  );
}

interface DevotionalProps {
  plan: DevotionalPlan;
  day: number;
  isToday: boolean;
  highlightVerse: number | null;
}

function Devotional({ plan, day, isToday, highlightVerse }: DevotionalProps) {
  const router = useRouter();
  const { progress, start } = useDevotional();
  const [lesson, setLesson] = useState<DevotionalDay | null>(null);
  const [failed, setFailed] = useState(false);
  const [askRef, setAskRef] = useState<string | null>(null);

  useEffect(() => {
    loadDevotionalDay(plan.id, day).then(setLesson, () => setFailed(true));
  }, [plan.id, day]);

  // Arriving from a reminder: bring that verse into view.
  useEffect(() => {
    if (!lesson || !highlightVerse) return;
    const verse = lesson.verses[highlightVerse - 1];
    if (verse)
      document
        .getElementById(`verse-${verse.ref}`)
        ?.scrollIntoView({ block: "center" });
  }, [lesson, highlightVerse]);

  const goTo = (target: number) =>
    router.replace(`/devotional?plan=${plan.id}&day=${target}`);
  const section = (heading: string) =>
    lesson?.sections.find((s) => s.heading === heading);
  const following = progress?.plan.id === plan.id;

  return (
    <div className="p-5 pb-10">
      <PageHeader
        title={plan.title}
        subtitle={
          isToday
            ? `Day ${day} of ${plan.days} · Today`
            : `Day ${day} of ${plan.days}`
        }
        back={{ href: "/today", label: "Today" }}
      />

      <nav className="mb-5 flex justify-between gap-2" aria-label="Days">
        <button
          type="button"
          onClick={() => goTo(day - 1)}
          disabled={day <= 1}
          className={`${chip} disabled:opacity-40`}
        >
          <ChevronLeft size={14} aria-hidden /> Day {Math.max(day - 1, 1)}
        </button>
        <button
          type="button"
          onClick={() => goTo(day + 1)}
          disabled={day >= plan.days}
          className={`${chip} disabled:opacity-40`}
        >
          Day {Math.min(day + 1, plan.days)}{" "}
          <ChevronRight size={14} aria-hidden />
        </button>
      </nav>

      {!following && (
        <section className={`${card} mb-5`}>
          <p className="mb-3 text-sm text-[var(--color-ink)]">
            {plan.kind === "devotional"
              ? "Follow this devotional to get today's lesson each morning and five verses through the day."
              : "Follow this study to get a new study each day, with the chapters to read."}
          </p>
          <button
            type="button"
            onClick={() => {
              start(plan.id, false);
              refreshReminders().catch(() => {});
              router.replace(`/devotional?plan=${plan.id}`);
            }}
            className={primary}
          >
            Start from day 1
          </button>
        </section>
      )}

      {failed && (
        <p role="alert" className="text-sm text-[var(--color-ink)]">
          This day could not be loaded. Check your connection and try again.
        </p>
      )}

      {!lesson && !failed && (
        <div className="animate-pulse space-y-3" aria-busy>
          <div className="h-8 w-3/4 rounded bg-[var(--color-card-muted)]" />
          <div className="h-24 rounded-2xl bg-[var(--color-card-muted)]" />
          <div className="h-40 rounded-2xl bg-[var(--color-card-muted)]" />
        </div>
      )}

      {lesson && (
        <article>
          {lesson.weekTheme && (
            <p className={`${eyebrow} mb-1`}>
              {lesson.week ? `Week ${lesson.week} · ` : ""}
              {lesson.weekTheme}
            </p>
          )}
          <h2 className="mb-3 font-[family-name:var(--font-heading)] text-[26px] leading-tight text-[var(--color-ink)]">
            {lesson.title}
          </h2>
          {lesson.theme && (
            <p className="mb-6 text-[15px] italic leading-relaxed text-[var(--color-ink-muted)]">
              {lesson.theme}
            </p>
          )}

          {section("Opening prayer") && (
            <LessonSection {...section("Opening prayer")!} />
          )}

          {lesson.readings.length > 0 && (
            <section className="mb-6">
              <h2 className="mb-2 font-[family-name:var(--font-heading)] text-xl text-[var(--color-ink)]">
                {plan.kind === "study" ? "Read first" : "Today's reading"}
              </h2>
              <ul className="space-y-2">
                {lesson.readings.map((reading) => (
                  <li key={reading.ref}>
                    <Link
                      href={`/bible?ref=${encodeURIComponent(readerRefFor(reading.ref))}`}
                      className="block rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5"
                    >
                      <span className="font-semibold text-[var(--color-gold-dark)]">
                        {reading.ref}
                      </span>
                      {reading.note && (
                        <span className="mt-0.5 block text-sm text-[var(--color-ink-muted)]">
                          {reading.note}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {section("Reflection and teaching") && (
            <LessonSection {...section("Reflection and teaching")!} />
          )}

          {lesson.verses.length > 0 && (
            <section className="mb-6">
              <h2 className="mb-1 font-[family-name:var(--font-heading)] text-xl text-[var(--color-ink)]">
                Verses through the day
              </h2>
              <p className="mb-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                Read each verse when it arrives. If something is unclear, you
                can ask up to 3 questions about it, or open the chapter.
              </p>
              {following && isToday && <ReminderToggle />}
              <ul className="space-y-3">
                {lesson.verses.map((verse, i) => (
                  <VerseCard
                    key={`${verse.ref}-${i}`}
                    verse={verse}
                    time={VERSE_TIMES[i]?.label ?? null}
                    highlighted={highlightVerse === i + 1}
                    onAsk={setAskRef}
                  />
                ))}
              </ul>
            </section>
          )}

          {lesson.sections
            .filter(
              (s) =>
                !["Opening prayer", "Reflection and teaching"].includes(
                  s.heading,
                ),
            )
            .map((s) => (
              <LessonSection key={s.heading} {...s} />
            ))}

          {isToday && (
            <p className="flex items-center gap-2 text-sm text-[var(--color-ink-muted)]">
              <BellRing size={16} aria-hidden /> Tomorrow brings day{" "}
              {Math.min(day + 1, plan.days)}.
            </p>
          )}
        </article>
      )}

      <BottomSheet
        open={askRef !== null}
        title="Ask"
        onClose={() => setAskRef(null)}
      >
        <AskPanel
          key={askRef ?? ""}
          passageRef={askRef}
          onClearPassage={() => setAskRef(null)}
          onOpenReference={(ref) =>
            router.push(`/bible?ref=${encodeURIComponent(ref)}`)
          }
          suggestions={SUGGESTIONS}
        />
      </BottomSheet>
    </div>
  );
}
