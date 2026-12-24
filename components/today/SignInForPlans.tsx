import Link from "next/link";
import { signInHref } from "@/lib/access";

/** On Today for someone not signed in: plans and devotionals need an account to keep their place. */
export default function SignInForPlans() {
  return (
    <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 text-center shadow-sm">
      <h2 className="mb-1 font-semibold text-[var(--color-ink)]">Follow a plan or devotional</h2>
      <p className="mb-4 text-sm text-[var(--color-ink-muted)]">
        Sign in with a free account and we&apos;ll keep your place each day.
      </p>
      <Link
        href={signInHref("/sign-in", "/today")}
        className="flex min-h-11 items-center justify-center rounded-xl bg-[var(--color-gold)] px-5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)] focus-visible:ring-offset-2"
      >
        Sign in
      </Link>
    </section>
  );
}
