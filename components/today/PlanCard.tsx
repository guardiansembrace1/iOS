"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight } from "lucide-react";
import { readingsFor } from "@/lib/plans";
import { continueReadingHref, lastPlace } from "@/lib/reading-place";
import { usePlan } from "@/lib/usePlan";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";
const primary = `flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--color-gold)] px-5 text-sm font-semibold text-white focus-visible:ring-offset-2 ${FOCUS_RING}`;
const card =
  "rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-sm";

/** Today's reading, or an invitation to start a plan. */
export default function PlanCard() {
  const { progress, finishDay } = usePlan();
  const place = lastPlace.useValue();
  const router = useRouter();

  if (!progress || progress.finished) {
    return (
      <section className={`${card} text-center`}>
        <h2 className="mb-1 font-semibold text-[var(--color-ink)]">
          {progress ? `You finished ${progress.plan.title}!` : "Read a little every day"}
        </h2>
        <p className="mb-4 text-sm text-[var(--color-ink-muted)]">
          {progress
            ? "Well done. Ready for another?"
            : "Pick a reading plan and we'll keep your place."}
        </p>
        <Link href="/plans" className={primary}>
          {progress ? "Choose another plan" : "Start a plan"}
        </Link>
      </section>
    );
  }

  const { plan, daysDone } = progress;
  const day = daysDone + 1;
  // Mark the day done, then carry on in the Bible where the reader left off.
  const finish = () => {
    finishDay();
    router.push(continueReadingHref(place));
  };
  return (
    <section className={card}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-[var(--color-ink)]">{plan.title}</h2>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Day {day} of {plan.days}
          </p>
        </div>
        <Link
          href="/plans"
          className={`-mr-2 -mt-2 flex min-h-11 shrink-0 items-center rounded-lg px-2 text-xs font-semibold text-[var(--color-gold-dark)] ${FOCUS_RING}`}
        >
          Change plan
        </Link>
      </div>

      <div
        role="progressbar"
        aria-label="Plan progress"
        aria-valuenow={daysDone}
        aria-valuemin={0}
        aria-valuemax={plan.days}
        className="mb-3 h-2 overflow-hidden rounded-full bg-[var(--color-card-muted)]"
      >
        <div
          className="h-full bg-[var(--color-gold)] transition-all"
          style={{ width: `${(daysDone / plan.days) * 100}%` }}
        />
      </div>

      <ul className="mb-4 divide-y divide-[var(--color-border)]">
        {readingsFor(plan, day).map((ref) => (
          <li key={ref}>
            <Link
              href={`/bible?ref=${encodeURIComponent(ref)}`}
              className={`flex min-h-11 items-center justify-between rounded text-sm font-medium text-[var(--color-ink)] ${FOCUS_RING}`}
            >
              {ref} <ChevronRight size={16} color="var(--color-gold)" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      <button type="button" onClick={finish} className={`w-full ${primary}`}>
        <Check size={16} aria-hidden /> Finish day {day}
      </button>
    </section>
  );
}
