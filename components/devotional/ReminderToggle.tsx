"use client";
import { useState } from "react";
import { allowReminders, refreshReminders, remindersAvailable } from "@/lib/reminders";
import { useDevotional } from "@/lib/useDevotional";

/** Switches the day's five verse reminders on and off. Phone app only. */
export default function ReminderToggle() {
  const { progress, setReminders } = useDevotional();
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!progress) return null;
  if (!remindersAvailable()) {
    return (
      <p className="mb-3 rounded-xl bg-[var(--color-card-muted)] p-3 text-sm text-[var(--color-ink)]">
        In the phone app, these verses can arrive as reminders at 9am, noon, 3pm, 6pm and 9pm.
      </p>
    );
  }

  async function toggle() {
    setBusy(true);
    const turningOn = !progress!.reminders;
    const allowed = turningOn ? await allowReminders() : true;
    setBlocked(turningOn && !allowed);
    if (allowed) {
      setReminders(turningOn);
      await refreshReminders();
    }
    setBusy(false);
  }

  return (
    <div className="mb-3">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-[var(--color-card-muted)] px-3.5 py-2">
        <span className="text-sm text-[var(--color-ink)]">
          Remind me at 9am, noon, 3pm, 6pm and 9pm
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={progress.reminders}
          onChange={toggle}
          disabled={busy}
          className="h-5 w-5 shrink-0 accent-[var(--color-gold)]"
        />
      </label>
      <p aria-live="polite" className="mt-1 text-xs text-[var(--color-ink-muted)]">
        {blocked && "Notifications are off for this app. Turn them on in your phone's Settings, then try again."}
      </p>
    </div>
  );
}
