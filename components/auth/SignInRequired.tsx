import Link from "next/link";
import ShieldLogo from "@/components/brand/ShieldLogo";
import { signInHref } from "@/lib/access";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)] focus-visible:ring-offset-2";

/** Shown in place of a screen that needs an account, with a way back after signing in. */
export default function SignInRequired({ reason, returnTo }: { reason: string; returnTo: string }) {
  return (
    <section className="flex min-h-full flex-col items-center justify-center p-8 text-center">
      <ShieldLogo className="mb-5 h-14 w-auto" />
      <h1 className="mb-2 font-[family-name:var(--font-heading)] text-2xl text-[var(--color-ink)]">
        Sign in to continue
      </h1>
      <p className="mb-6 max-w-xs text-sm leading-relaxed text-[var(--color-ink-muted)]">{reason}</p>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <Link
          href={signInHref("/sign-in", returnTo)}
          className={`flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-gold)] px-5 text-sm font-semibold text-white ${FOCUS_RING}`}
        >
          Sign in
        </Link>
        <Link
          href={signInHref("/sign-up", returnTo)}
          className={`flex min-h-11 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-5 text-sm font-semibold text-[var(--color-ink)] ${FOCUS_RING}`}
        >
          Create a free account
        </Link>
      </div>
      <p className="mt-6 text-xs text-[var(--color-ink-muted)]">
        You can read the Bible without an account.
      </p>
    </section>
  );
}
