import { Phone, Sparkles } from "lucide-react";
import type { AskAnswer } from "@/lib/ask";

interface AskAnswerCardProps {
  result: AskAnswer;
  onOpenReference: (ref: string) => void;
}

export default function AskAnswerCard({ result, onOpenReference }: AskAnswerCardProps) {
  if (result.crisis) return <CrisisCard message={result.answer} />;

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      {/* Refusals are fixed wording, so only real answers carry the label. */}
      {!result.refused && (
        <p className="mb-2 inline-flex items-center gap-1 rounded-full bg-[var(--color-card-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink)]">
          <Sparkles size={13} aria-hidden /> AI-generated
        </p>
      )}
      <p className="whitespace-pre-line text-[15px] leading-relaxed text-[var(--color-ink)]">
        {result.answer}
      </p>

      {result.citations.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Passages used
          </h3>
          <ul className="flex flex-wrap gap-2">
            {result.citations.map(({ ref, pool, pool_name }) => (
              <li key={`${pool}:${ref}`}>
                <button
                  type="button"
                  onClick={() => onOpenReference(ref)}
                  className="min-h-11 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]"
                >
                  <span className="block text-sm font-semibold text-[var(--color-gold-dark)]">
                    {ref}
                  </span>
                  <span className="block text-[11px] text-[var(--color-ink-muted)]">
                    {pool_name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const CRISIS_LINK =
  "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl p-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-success)]";

function CrisisCard({ message }: { message: string }) {
  return (
    <div className="rounded-2xl bg-[var(--color-success-bg)] p-4">
      <p className="text-[15px] leading-relaxed text-[var(--color-ink)]">{message}</p>
      <div className="mt-4 flex gap-2">
        <a href="tel:988" className={`${CRISIS_LINK} bg-[var(--color-success)] text-white`}>
          <Phone size={16} aria-hidden /> Call 988
        </a>
        <a
          href="sms:988"
          className={`${CRISIS_LINK} border border-[var(--color-success)] text-[var(--color-success)]`}
        >
          Text 988
        </a>
      </div>
    </div>
  );
}
