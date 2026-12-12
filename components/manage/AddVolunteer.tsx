"use client";
import { useState, type FormEvent } from "react";
import FormBanner from "@/components/auth/FormBanner";
import TextField from "@/components/auth/TextField";
import InviteOutcome from "@/components/manage/InviteOutcome";
import { inviteVolunteer, type InviteResult } from "@/lib/volunteers";

/** Makes a volunteer of someone who did not apply through the app. */
export default function AddVolunteer({ onAdded }: { onAdded: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [added, setAdded] = useState<{ name: string; result: InviteResult } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setAdded(null);
    setBusy(true);
    try {
      const name = fullName.trim();
      const result = await inviteVolunteer({ full_name: name, email: email.trim() });
      setAdded({ name, result });
      setFullName("");
      setEmail("");
      onAdded();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm"
    >
      <TextField label="Full name" value={fullName} onChange={setFullName} disabled={busy} />
      <TextField
        label="Email"
        type="email"
        inputMode="email"
        value={email}
        onChange={setEmail}
        disabled={busy}
      />
      {error && <FormBanner tone="error">{error}</FormBanner>}
      <button
        type="submit"
        disabled={busy || !fullName.trim() || !email.trim()}
        className="min-h-11 w-full rounded-xl bg-[var(--color-gold)] text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--color-gold-dark)] disabled:opacity-60"
      >
        {busy ? "Adding…" : "Add volunteer"}
      </button>
      {added && <InviteOutcome {...added} />}
    </form>
  );
}
