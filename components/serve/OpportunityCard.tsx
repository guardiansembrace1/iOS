"use client";
import { useState } from "react";
import { CalendarDays, Check, MapPin, Users } from "lucide-react";
import FormBanner from "@/components/auth/FormBanner";
import AdminTools from "@/components/serve/AdminTools";
import { PRIMARY, SECONDARY } from "@/components/serve/styles";
import { formatWhen } from "@/lib/dates";
import { leaveOpportunity, takeOpportunity, type Opportunity } from "@/lib/opportunities";

interface OpportunityCardProps {
  opportunity: Opportunity;
  canManage: boolean;
  onEdit: () => void;
  /** Loads the list again. */
  onChanged: () => Promise<void>;
}

export default function OpportunityCard({
  opportunity,
  canManage,
  onEdit,
  onChanged,
}: OpportunityCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { id, title, description, location, starts_at, ends_at, slots_available, taken, mine } =
    opportunity;
  const full = slots_available !== null && taken >= slots_available;

  async function run(action: (id: string) => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await action(id);
    } catch (e) {
      setError((e as Error).message);
    }
    // After a failure too: someone else may have just taken the last place.
    await onChanged();
    setBusy(false);
  }

  return (
    <li className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
      <h2 className="text-base font-semibold text-[var(--color-ink)]">{title}</h2>
      <ul className="my-2 space-y-1.5 text-sm text-[var(--color-ink-muted)]">
        {starts_at && (
          <li className="flex items-center gap-2">
            <CalendarDays size={15} aria-hidden className="shrink-0" />
            {formatWhen(starts_at, ends_at)}
          </li>
        )}
        <li className="flex items-center gap-2">
          <MapPin size={15} aria-hidden className="shrink-0" />
          {location ?? "Place to be confirmed"}
        </li>
        <li className="flex items-center gap-2">
          <Users size={15} aria-hidden className="shrink-0" />
          {slots_available === null
            ? `${taken} signed up`
            : `${taken} of ${slots_available} places taken`}
        </li>
      </ul>
      {description && (
        <p className="mb-3 whitespace-pre-line break-words text-sm leading-relaxed text-[var(--color-ink)]">
          {description}
        </p>
      )}

      {error && (
        <div className="mb-3">
          <FormBanner tone="error">{error}</FormBanner>
        </div>
      )}
      {mine ? (
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-success)]">
            <Check size={16} aria-hidden /> You are signed up
          </p>
          <button
            type="button"
            onClick={() => run(leaveOpportunity)}
            disabled={busy}
            aria-label={`Cancel my place: ${title}`}
            className={SECONDARY}
          >
            {busy ? "Working…" : "Cancel my place"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => run(takeOpportunity)}
          disabled={busy || full}
          aria-label={full ? `Full: ${title}` : `Sign up: ${title}`}
          className={`${full ? SECONDARY : PRIMARY} w-full`}
        >
          {busy ? "Working…" : full ? "Full" : "Sign up"}
        </button>
      )}

      {canManage && <AdminTools opportunity={opportunity} onEdit={onEdit} onDeleted={onChanged} />}
    </li>
  );
}
