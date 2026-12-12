"use client";
import { useState } from "react";
import FormBanner from "@/components/auth/FormBanner";
import { DANGER, SECONDARY } from "@/components/serve/styles";
import { deleteOpportunity, listSignups, type Opportunity, type Signup } from "@/lib/opportunities";

interface AdminToolsProps {
  opportunity: Opportunity;
  onEdit: () => void;
  onDeleted: () => Promise<void>;
}

const link =
  "min-h-11 rounded-lg text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)] disabled:opacity-60";

/** Who signed up, edit and delete. */
export default function AdminTools({ opportunity, onEdit, onDeleted }: AdminToolsProps) {
  const { id, title, taken } = opportunity;
  const [signups, setSignups] = useState<Signup[] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const toggleSignups = () =>
    signups ? setSignups(null) : run(async () => setSignups(await listSignups(id)));
  const remove = () =>
    run(async () => {
      await deleteOpportunity(id);
      await onDeleted();
    });

  return (
    <div className="mt-3 border-t border-[var(--color-border)] pt-1">
      <div className="flex gap-5">
        <button
          type="button"
          onClick={toggleSignups}
          disabled={busy}
          aria-expanded={signups !== null}
          aria-label={`Who signed up: ${title}`}
          className={`${link} mr-auto text-[var(--color-gold-dark)]`}
        >
          {signups ? "Hide names" : "Who signed up"}
        </button>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${title}`}
          className={`${link} text-[var(--color-gold-dark)]`}
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={`Delete ${title}`}
          className={`${link} text-red-600`}
        >
          Delete
        </button>
      </div>

      {error && <FormBanner tone="error">{error}</FormBanner>}

      {signups?.length === 0 && (
        <p className="pb-1 text-sm text-[var(--color-ink-muted)]">Nobody yet.</p>
      )}
      {signups && signups.length > 0 && (
        <ul className="space-y-2 pb-1 text-sm text-[var(--color-ink)]">
          {signups.map((person) => (
            <li key={person.id} className="break-words">
              {person.full_name && <span className="font-semibold">{person.full_name} · </span>}
              <a href={`mailto:${person.email}`} className="underline">
                {person.email}
              </a>
            </li>
          ))}
        </ul>
      )}

      {confirming && (
        <div className="mt-1 rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="mb-3 text-sm text-red-700">
            Delete this opportunity?
            {taken > 0 &&
              ` ${taken} signed up and will not be told, so you may want to write to them first.`}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={remove} disabled={busy} className={`${DANGER} flex-1`}>
              {busy ? "Deleting…" : "Yes, delete"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={busy}
              className={`${SECONDARY} flex-1`}
            >
              Keep it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
