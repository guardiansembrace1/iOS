"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { InviteResult } from "@/lib/volunteers";

/** What happened after adding a volunteer, and what is left to do. */
export default function InviteOutcome({ name, result }: { name: string; result: InviteResult }) {
  const [copied, setCopied] = useState(false);

  if (result.outcome !== "link") {
    return (
      <p role="status" className="text-sm leading-relaxed text-[var(--color-success)]">
        {result.outcome === "emailed"
          ? `${name} is now a volunteer. We emailed them a link to set a password.`
          : `${name} is now a volunteer. They already have an account, so they can sign in.`}
      </p>
    );
  }

  const { link } = result;
  return (
    <div role="status" className="space-y-3">
      <p className="text-sm leading-relaxed text-[var(--color-ink)]">
        {name} is now a volunteer, but we could not email them. Send them this link yourself so
        they can set a password. It works once, so only share it with {name}.
      </p>
      <input
        readOnly
        value={link}
        aria-label={`Invite link for ${name}`}
        onFocus={(e) => e.target.select()}
        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs"
      />
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(link);
          setCopied(true);
        }}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-gold)] text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-gold-dark)]"
      >
        {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}
