/**
 * Which screens need an account. Everything else (Today, the Bible, Mission,
 * Give, saved verses) works without one. Sign-in is asked for only where
 * something is kept for the person: Ask's daily questions, reading plans and
 * devotionals, the profile, and volunteering.
 */
const SIGN_IN_REQUIRED: { path: string; reason: string }[] = [
  { path: "/ask", reason: "Sign in to ask questions about the Bible. It lets us keep your 15 questions a day for you." },
  { path: "/plans", reason: "Sign in to follow a reading plan or devotional, so your place is kept." },
  { path: "/devotional", reason: "Sign in to follow a devotional, so your place is kept." },
  { path: "/profile", reason: "Sign in to see your profile." },
  { path: "/serve", reason: "Sign in to volunteer with Guardian's Embrace." },
  { path: "/volunteer-apply", reason: "Sign in to apply as a volunteer." },
  { path: "/manage", reason: "Sign in to manage the ministry's tools." },
];

/** Why this screen needs an account, or null when anyone can use it. */
export function signInReason(pathname: string): string | null {
  const match = SIGN_IN_REQUIRED.find(
    ({ path }) => pathname === path || pathname.startsWith(`${path}/`)
  );
  return match?.reason ?? null;
}

/**
 * Where to go after signing in. Only a path inside the app is accepted, so a
 * link can't send someone to another site.
 */
export function afterSignIn(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/today";
}

/** The sign-in or sign-up link that comes back to this screen afterwards. */
export function signInHref(page: "/sign-in" | "/sign-up", returnTo: string): string {
  return `${page}?next=${encodeURIComponent(returnTo)}`;
}
