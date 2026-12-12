import { ChevronLeft } from "lucide-react";

interface BackBarProps {
  title: string;
  backLabel: string;
  onBack: () => void;
  /** Makes the title a button, for switching chapter. */
  onTitle?: () => void;
  children?: React.ReactNode;
}

export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";

/** The bar at the top of every Bible screen after the cover. */
export default function BackBar({ title, backLabel, onBack, onTitle, children }: BackBarProps) {
  const heading = "truncate font-[family-name:var(--font-heading)] text-lg text-[var(--color-ink)]";
  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-[var(--color-border)] bg-[var(--color-bg)] py-1.5 pl-1.5 pr-4">
      <button
        type="button"
        onClick={onBack}
        aria-label={backLabel}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${FOCUS_RING}`}
      >
        <ChevronLeft size={24} color="var(--color-gold-dark)" />
      </button>
      <h1 className="min-w-0 flex-1">
        {onTitle ? (
          <button
            type="button"
            onClick={onTitle}
            aria-label={`${title}. Choose another chapter`}
            className={`min-h-11 max-w-full rounded-lg pr-2 text-left ${heading} ${FOCUS_RING}`}
          >
            {title}
          </button>
        ) : (
          <span className={`block ${heading}`}>{title}</span>
        )}
      </h1>
      {children}
    </div>
  );
}
