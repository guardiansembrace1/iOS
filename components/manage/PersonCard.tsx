"use client";
import { useState } from "react";
import type { Person } from "@/lib/people";
import { ASSIGNABLE_ROLES, ROLE_LABELS, type AssignableRole } from "@/lib/roles";

interface PersonCardProps {
  person: Person;
  isYou: boolean;
  canChangeRole: boolean;
  onChangeRole: (role: AssignableRole) => Promise<void>;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";

/** One person. A new role is picked first and then confirmed, to prevent slips. */
export default function PersonCard({ person, isYou, canChangeRole, onChangeRole }: PersonCardProps) {
  const [picked, setPicked] = useState<AssignableRole | null>(null);
  const [saving, setSaving] = useState(false);
  const name = person.full_name || person.email || "Unnamed";
  const changing = picked !== null && picked !== person.role;

  async function confirm() {
    if (!picked) return;
    setSaving(true);
    await onChangeRole(picked);
    setSaving(false);
    setPicked(null);
  }

  return (
    <li className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
            {name} {isYou && <span className="font-normal text-[var(--color-ink-muted)]">(you)</span>}
          </p>
          {person.full_name && (
            <p className="truncate text-xs text-[var(--color-ink-muted)]">{person.email}</p>
          )}
        </div>

        {/* Your own role is fixed here, so you cannot lock yourself out by mistake. */}
        {canChangeRole && !isYou ? (
          <select
            value={picked ?? person.role}
            onChange={(e) => setPicked(e.target.value as AssignableRole)}
            disabled={saving}
            aria-label={`Role for ${name}`}
            className={`min-h-11 shrink-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm ${FOCUS_RING}`}
          >
            {ASSIGNABLE_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        ) : (
          <span className="shrink-0 rounded-full bg-[var(--color-card-muted)] px-2.5 py-1 text-xs font-semibold">
            {ROLE_LABELS[person.role]}
          </span>
        )}
      </div>

      {changing && (
        <div className="mt-3 border-t border-[var(--color-border)] pt-3">
          <p className="mb-3 text-sm text-[var(--color-ink)]">
            Change {name} from {ROLE_LABELS[person.role]} to {ROLE_LABELS[picked]}?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={confirm}
              disabled={saving}
              className={`min-h-11 flex-1 rounded-xl bg-[var(--color-gold)] text-sm font-semibold text-white disabled:opacity-60 ${FOCUS_RING}`}
            >
              {saving ? "Saving…" : "Change role"}
            </button>
            <button
              type="button"
              onClick={() => setPicked(null)}
              disabled={saving}
              className={`min-h-11 flex-1 rounded-xl border border-[var(--color-border)] text-sm font-semibold text-[var(--color-ink)] ${FOCUS_RING}`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
