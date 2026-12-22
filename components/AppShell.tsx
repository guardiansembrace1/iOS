"use client";
import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Book, Heart, Home, ShieldCheck, Sparkles } from "lucide-react";
import Header from "@/components/Header";
import ReminderSync from "@/components/devotional/ReminderSync";
import { useSession } from "@/lib/useSession";

const TABS = [
  { href: "/today", label: "Today", Icon: Home },
  { href: "/bible", label: "Bible", Icon: Book },
  { href: "/ask", label: "Ask", Icon: Sparkles },
  { href: "/mission", label: "Mission", Icon: ShieldCheck },
  { href: "/give", label: "Give", Icon: Heart },
];

/** Pages people can open before signing in. Everything else needs an account. */
const OPEN_PATHS = [
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/privacy",
];
/** Pages a signed-in person has no reason to see. */
const SIGNED_OUT_ONLY = ["/sign-in", "/sign-up"];

/**
 * The header, the page and the tab bar. Sends anyone who is not signed in to
 * the sign-in page. This is for the screens only: Ask and the database check
 * the account themselves.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession();
  const open = OPEN_PATHS.includes(pathname);
  const signedIn = session === "signed-in";

  useEffect(() => {
    if (session === "signed-out" && !open) router.replace("/sign-in");
    if (signedIn && SIGNED_OUT_ONLY.includes(pathname))
      router.replace("/today");
  }, [session, signedIn, open, pathname, router]);

  const showPage = open || signedIn;

  // Full-bleed on phones, framed like a device on wider screens.
  return (
    <div className="flex flex-col h-screen md:h-[calc(100vh-3rem)] max-w-md mx-auto bg-[var(--color-bg)] md:rounded-[2rem] md:shadow-2xl overflow-hidden">
      <Header />
      {signedIn && <ReminderSync />}
      <main className="flex-1 overflow-y-auto" aria-busy={!showPage}>
        {showPage ? children : null}
      </main>
      {signedIn && (
        <nav className="flex border-t border-[var(--color-border)] bg-[var(--color-card)] safe-bottom shrink-0">
          {TABS.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className="flex-1 flex flex-col items-center gap-0.5 py-2.5 transition-colors"
              >
                <Icon
                  size={20}
                  strokeWidth={active ? 2.4 : 1.8}
                  color={
                    active ? "var(--color-gold)" : "var(--color-ink-muted)"
                  }
                />
                <span
                  className="text-[11px] font-medium"
                  style={{
                    color: active
                      ? "var(--color-gold)"
                      : "var(--color-ink-muted)",
                  }}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
