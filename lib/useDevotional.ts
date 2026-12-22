"use client";
import { createDeviceStore } from "./device-store";
import { dayNumber, getDevotional, localDateKey, type DevotionalPlan } from "./devotionals";

interface StoredDevotional {
  planId: string;
  /** Local date the plan was started, such as "2026-12-22". */
  startedOn: string;
  /** Whether the day's five verses arrive as reminders. */
  reminders: boolean;
}

const store = createDeviceStore<StoredDevotional | null>(
  "ge.devotional",
  null,
  (value): value is StoredDevotional | null =>
    value === null ||
    (typeof value === "object" &&
      typeof (value as StoredDevotional).planId === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test((value as StoredDevotional).startedOn) &&
      typeof (value as StoredDevotional).reminders === "boolean")
);

export interface DevotionalProgress {
  plan: DevotionalPlan;
  startedOn: string;
  /** Today's day in the plan, from 1. */
  today: number;
  reminders: boolean;
}

/** The devotional being followed on this device, and today's day in it. */
export function useDevotional() {
  const stored = store.useValue();
  const plan = getDevotional(stored?.planId ?? null);
  const progress: DevotionalProgress | null =
    stored && plan
      ? {
          plan,
          startedOn: stored.startedOn,
          today: dayNumber(stored.startedOn, new Date(), plan.days),
          reminders: stored.reminders,
        }
      : null;

  return {
    progress,
    start: (planId: string, reminders: boolean) =>
      store.set({ planId, startedOn: localDateKey(new Date()), reminders }),
    setReminders: (reminders: boolean) => {
      if (stored) store.set({ ...stored, reminders });
    },
    stop: () => store.set(null),
  };
}

/** The same value, read once outside React (for rescheduling reminders). */
export const readDevotional = () => store.get();
