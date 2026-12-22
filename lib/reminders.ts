"use client";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications, type LocalNotificationSchema } from "@capacitor/local-notifications";
import { dayNumber, getDevotional, loadDevotionalDay, VERSE_TIMES } from "./devotionals";
import { readDevotional } from "./useDevotional";

/**
 * The day's five verses as phone notifications, at the times in VERSE_TIMES.
 * They are scheduled on the phone itself, a week ahead, and scheduled again
 * whenever the app opens, so nothing is sent from a server. On the web this
 * does nothing.
 */

const DAYS_AHEAD = 7;
/** Notification ids 1000-1999 belong to the devotional. */
const FIRST_ID = 1000;
const LAST_ID = 1999;

export const remindersAvailable = () => Capacitor.isNativePlatform();

/** Asks the phone for permission. True when reminders can be shown. */
export async function allowReminders(): Promise<boolean> {
  if (!remindersAvailable()) return false;
  const current = await LocalNotifications.checkPermissions();
  if (current.display === "granted") return true;
  return (await LocalNotifications.requestPermissions()).display === "granted";
}

async function cancelAll() {
  const { notifications } = await LocalNotifications.getPending();
  const ours = notifications.filter((n) => n.id >= FIRST_ID && n.id <= LAST_ID);
  if (ours.length) await LocalNotifications.cancel({ notifications: ours.map(({ id }) => ({ id })) });
}

/** Clears and re-creates the coming week's reminders from what is stored on the device. */
export async function refreshReminders(): Promise<void> {
  if (!remindersAvailable()) return;
  await cancelAll();

  const stored = readDevotional();
  const plan = getDevotional(stored?.planId ?? null);
  if (!stored || !plan || !stored.reminders) return;
  if ((await LocalNotifications.checkPermissions()).display !== "granted") return;

  const now = new Date();
  const notifications: LocalNotificationSchema[] = [];
  for (let offset = 0; offset < DAYS_AHEAD; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const day = dayNumber(stored.startedOn, date, plan.days);
    // Past the last day, the reminders stop.
    if (dayNumber(stored.startedOn, date, plan.days + 1) > plan.days) break;
    const lesson = await loadDevotionalDay(plan.id, day).catch(() => null);
    if (!lesson) continue;

    lesson.verses.slice(0, VERSE_TIMES.length).forEach((verse, slot) => {
      const at = new Date(date);
      at.setHours(VERSE_TIMES[slot].hour, 0, 0, 0);
      if (at <= now) return;
      notifications.push({
        id: FIRST_ID + offset * 10 + slot,
        title: verse.label ? `${verse.label}: ${verse.ref}` : verse.ref,
        body: verse.bridge ?? lesson.title,
        schedule: { at, allowWhileIdle: true },
        extra: { path: `/devotional?plan=${plan.id}&day=${day}&verse=${slot + 1}` },
      });
    });
  }
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}

/** Opens the verse when a reminder is tapped. Returns a function that stops listening. */
export function onReminderTapped(open: (path: string) => void): () => void {
  if (!remindersAvailable()) return () => {};
  const handle = LocalNotifications.addListener("localNotificationActionPerformed", (action) => {
    const path: unknown = action.notification.extra?.path;
    if (typeof path === "string" && path.startsWith("/devotional?")) open(path);
  });
  return () => {
    handle.then((h) => h.remove());
  };
}
