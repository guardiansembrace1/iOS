import { FOCUS_RING } from "@/components/bible/BackBar";

interface BibleCoverProps {
  onStart: () => void;
  /** Where the reader left off, such as "John 3". */
  continueRef?: string;
  onContinue: () => void;
}

/** The closed Bible shown when the tab opens. */
export default function BibleCover({ onStart, continueRef, onContinue }: BibleCoverProps) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-6 py-8">
      <h1 className="sr-only">The Holy Bible, King James Version</h1>

      <div aria-hidden className="relative mb-9 h-[300px] w-[214px]">
        {/* Page edges, showing on the right and below the cover. */}
        <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-l-sm rounded-r-lg border border-[var(--color-border)] bg-[repeating-linear-gradient(90deg,#fff_0_1px,var(--color-card-muted)_1px_3px)] shadow-xl" />
        <div className="absolute inset-0 flex flex-col items-center justify-between rounded-l-sm rounded-r-lg bg-[var(--color-bg-dark)] py-9 pl-4 text-center text-[var(--color-gold)] shadow-lg">
          <div className="absolute inset-y-0 left-0 w-4 rounded-l-sm border-r border-white/10 bg-black/40" />
          <div className="absolute inset-y-3 left-7 right-3 rounded border border-[var(--color-gold)]/50" />
          <p className="font-[family-name:var(--font-heading)] text-xl leading-snug">
            The Holy
            <br />
            Bible
          </p>
          <p className="font-[family-name:var(--font-heading)] text-5xl tracking-wide">KJV</p>
          <p className="text-[10px] uppercase tracking-[0.18em]">King James Version</p>
        </div>
      </div>

      <div className="w-full max-w-[260px] space-y-3">
        <button
          type="button"
          onClick={onStart}
          className={`min-h-12 w-full rounded-xl bg-[var(--color-gold)] text-sm font-semibold text-white shadow-sm focus-visible:ring-offset-2 ${FOCUS_RING}`}
        >
          Start
        </button>
        {continueRef && (
          <button
            type="button"
            onClick={onContinue}
            className={`min-h-12 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-sm font-semibold text-[var(--color-ink)] ${FOCUS_RING}`}
          >
            Continue {continueRef}
          </button>
        )}
      </div>
    </div>
  );
}
