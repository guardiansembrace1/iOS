"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { DEVOTIONALS } from "@/lib/devotionals";
import { PLANS } from "@/lib/plans";
import { refreshReminders } from "@/lib/reminders";
import { useDevotional } from "@/lib/useDevotional";
import { usePlan } from "@/lib/usePlan";

const button =
  "min-h-11 rounded-xl px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-gold-dark)]";

export default function PlansPage() {
  const router = useRouter();
  const { progress, start } = usePlan();
  // Starting a plan ends the one under way, so that is confirmed first.
  const [confirming, setConfirming] = useState<string | null>(null);
  const underWay = progress && !progress.finished && progress.daysDone > 0 ? progress : null;

  function begin(planId: string) {
    start(planId);
    router.push("/today");
  }

  return (
    <div className="p-5 pb-10">
      <PageHeader
        title="Reading plans"
        subtitle="Go at your own pace. Your place is kept on this device."
        back={{ href: "/today", label: "Today" }}
      />
      <Devotionals kind="devotional" heading="Daily devotionals" />
      <Devotionals kind="study" heading="Year-long studies" />
      <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
        Bible reading plans
      </h2>
      <ul className="space-y-3">
        {PLANS.map((plan) => (
          <li
            key={plan.id}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm"
          >
            <h2 className="font-semibold text-[var(--color-ink)]">{plan.title}</h2>
            <p className="mb-3 mt-0.5 text-sm text-[var(--color-ink-muted)]">
              {plan.days} days · {plan.description}
            </p>

            {progress?.plan.id === plan.id && !progress.finished ? (
              <p className="flex min-h-11 items-center text-sm font-semibold text-[var(--color-success)]">
                You are on day {progress.daysDone + 1}
              </p>
            ) : underWay && confirming === plan.id ? (
              <>
                <p className="mb-3 text-sm text-[var(--color-ink)]">
                  This ends {underWay.plan.title}, where you are on day {underWay.daysDone + 1}.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => begin(plan.id)}
                    className={`${button} flex-1 bg-[var(--color-gold)] text-white`}
                  >
                    Switch plan
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(null)}
                    className={`${button} flex-1 border border-[var(--color-border)] text-[var(--color-ink)]`}
                  >
                    Keep mine
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => (underWay ? setConfirming(plan.id) : begin(plan.id))}
                aria-label={`Start ${plan.title}`}
                className={`${button} bg-[var(--color-gold)] text-white`}
              >
                Start
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The ministry's devotionals or studies. One of all of them is followed at a time. */
function Devotionals({ kind, heading }: { kind: "devotional" | "study"; heading: string }) {
  const router = useRouter();
  const { progress, start } = useDevotional();

  function begin(planId: string) {
    start(planId, false);
    refreshReminders().catch(() => {});
    router.push(`/devotional?plan=${planId}`);
  }

  return (
    <section className="mb-7">
      <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
        {heading}
      </h2>
      <ul className="space-y-3">
        {DEVOTIONALS.filter((plan) => plan.kind === kind).map((plan) => {
          const following = progress?.plan.id === plan.id;
          return (
            <li
              key={plan.id}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm"
            >
              <h3 className="font-semibold text-[var(--color-ink)]">{plan.title}</h3>
              <p className="mb-3 mt-0.5 text-sm text-[var(--color-ink-muted)]">
                {plan.days} days · {plan.description}
              </p>
              {following ? (
                <Link
                  href={`/devotional?plan=${plan.id}`}
                  className={`${button} inline-flex items-center bg-[var(--color-gold)] text-white`}
                >
                  Continue · Day {progress.today}
                </Link>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => begin(plan.id)}
                    aria-label={`Start ${plan.title}`}
                    className={`${button} bg-[var(--color-gold)] text-white`}
                  >
                    {progress ? "Switch to this" : "Start"}
                  </button>
                  <Link
                    href={`/devotional?plan=${plan.id}&day=1`}
                    className={`${button} inline-flex items-center border border-[var(--color-border)] text-[var(--color-ink)]`}
                  >
                    Preview day 1
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
