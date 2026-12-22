"use client";
import { Fragment, useState } from "react";
import { BookOpen, Check, Copy, Phone, Sparkles, X } from "lucide-react";
import { useKjvText } from "@/components/bible/useKjvText";
import type { AskAnswer, Citation } from "@/lib/ask";

interface AskAnswerCardProps {
  result: AskAnswer;
  onOpenReference: (ref: string) => void;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";

export default function AskAnswerCard({ result, onOpenReference }: AskAnswerCardProps) {
  const [openRef, setOpenRef] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (result.crisis) return <CrisisCard message={result.answer} />;

  const known = new Set(result.citations.map((c) => c.ref));
  const toggle = (ref: string) => setOpenRef((current) => (current === ref ? null : ref));

  async function copy() {
    const sources = result.citations.map((c) => c.ref).join("; ");
    await navigator.clipboard?.writeText(`${result.answer}${sources ? `\n\n${sources} (KJV)` : ""}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-2xl rounded-tl-md border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
      {/* Refusals are fixed wording, so only real answers carry the label. */}
      {!result.refused && (
        <p className="mb-2 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-gold)]">
          <Sparkles size={12} aria-hidden /> AI answer from the KJV
        </p>
      )}
      <p className="whitespace-pre-line text-[15px] leading-relaxed text-[var(--color-ink)]">
        {withReferenceLinks(result.answer, known, openRef, toggle)}
      </p>

      {openRef && (
        <PassagePreview
          reference={openRef}
          onClose={() => setOpenRef(null)}
          onOpen={() => onOpenReference(openRef)}
        />
      )}

      {result.citations.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Passages used · tap to read
          </h3>
          <ul className="flex flex-wrap gap-2">
            {result.citations.map((citation) => (
              <li key={`${citation.pool}:${citation.ref}`}>
                <CitationChip
                  citation={citation}
                  open={openRef === citation.ref}
                  onClick={() => toggle(citation.ref)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      {!result.refused && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={copy}
            className={`flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[var(--color-ink-muted)] ${FOCUS_RING}`}
          >
            {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            <span aria-live="polite">{copied ? "Copied" : "Copy answer"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Answers cite like "(Luke 17:1-5; Matthew 18:33-35)". Each cited reference
 * becomes a button that shows the passage under the answer.
 */
function withReferenceLinks(
  answer: string,
  known: Set<string>,
  openRef: string | null,
  toggle: (ref: string) => void
) {
  return answer.split(/(\([^()]+\))/).map((part, i) => {
    const refs = /^\((.+)\)$/.exec(part)?.[1].split(/;\s*/);
    if (!refs || !refs.every((ref) => known.has(ref))) return <Fragment key={i}>{part}</Fragment>;
    return (
      <Fragment key={i}>
        (
        {refs.map((ref, j) => (
          <Fragment key={ref}>
            {j > 0 && "; "}
            <button
              type="button"
              onClick={() => toggle(ref)}
              aria-expanded={openRef === ref}
              className={`rounded font-semibold text-[var(--color-gold-dark)] underline decoration-dotted underline-offset-2 ${FOCUS_RING}`}
            >
              {ref}
            </button>
          </Fragment>
        ))}
        )
      </Fragment>
    );
  });
}

function CitationChip({
  citation,
  open,
  onClick,
}: {
  citation: Citation;
  open: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      className={`min-h-11 rounded-xl border px-3 py-1.5 text-left ${
        open
          ? "border-[var(--color-gold)] bg-[var(--color-card-muted)]"
          : "border-[var(--color-border)] bg-[var(--color-bg)]"
      } ${FOCUS_RING}`}
    >
      <span className="block text-sm font-semibold text-[var(--color-gold-dark)]">{citation.ref}</span>
      <span className="block text-[11px] text-[var(--color-ink-muted)]">{citation.pool_name}</span>
    </button>
  );
}

/** The KJV text of a cited passage, shown inside the answer. */
function PassagePreview({
  reference,
  onClose,
  onOpen,
}: {
  reference: string;
  onClose: () => void;
  onOpen: () => void;
}) {
  const kjv = useKjvText(reference);
  return (
    <div className="mt-3 rounded-xl bg-[var(--color-card-muted)] p-3.5" aria-live="polite">
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[var(--color-ink)]">{reference}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${reference}`}
          className={`-mr-2 flex h-11 w-11 items-center justify-center rounded-full ${FOCUS_RING}`}
        >
          <X size={15} color="var(--color-ink-muted)" aria-hidden />
        </button>
      </div>
      {kjv.status === "loading" && (
        <div className="h-4 w-4/5 rounded bg-[var(--color-border)] motion-safe:animate-pulse" />
      )}
      {kjv.status === "ready" && (
        <p className="font-[family-name:var(--font-heading)] text-base leading-relaxed text-[var(--color-ink)]">
          {kjv.text}
        </p>
      )}
      <button
        type="button"
        onClick={onOpen}
        className={`mt-2 flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--color-gold-dark)] ${FOCUS_RING}`}
      >
        <BookOpen size={15} aria-hidden /> Open in the Bible
      </button>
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
