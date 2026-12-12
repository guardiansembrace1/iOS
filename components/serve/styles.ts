const button =
  "flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-gold-dark)] disabled:opacity-60";

export const PRIMARY = `${button} bg-[var(--color-gold)] text-white`;
export const SECONDARY = `${button} border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-ink)]`;
export const DANGER = `${button} bg-red-600 text-white`;
