/** Shared classes for the devotional screens, matching the Today page. */
export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";
export const card =
  "rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-sm";
export const chip = `flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--color-card-muted)] px-3.5 text-xs font-medium text-[var(--color-ink)] ${FOCUS_RING}`;
export const primary = `flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--color-gold)] px-5 text-sm font-semibold text-white focus-visible:ring-offset-2 ${FOCUS_RING}`;
export const eyebrow = "text-[11px] font-semibold uppercase tracking-wider text-[var(--color-gold)]";
