import { parseReference, referenceFor } from "./bible.ts";

/**
 * The ministry's daily devotionals and year-long studies. The lessons are built from the ministry's
 * documents by scripts/devotionals/build.mjs into public/devotionals/.
 */

export interface DevotionalPlan {
  id: string;
  /** Devotionals have five verses a day; studies are one longer study a day. */
  kind: "devotional" | "study";
  title: string;
  description: string;
  days: number;
}

export const DEVOTIONALS: DevotionalPlan[] = [
  {
    id: "emotional-intelligence",
    kind: "devotional",
    title: "Emotional Intelligence",
    description:
      "Through Ecclesiastes, a chapter a week, rebuilding biblical emotional intelligence after hard seasons.",
    days: 84,
  },
  {
    id: "guarding-your-spirit",
    kind: "devotional",
    title: "Guarding Your Spirit in a Hostile World",
    description: "A Psalm and a Proverb each day, for standing firm with a guarded heart.",
    days: 146,
  },
  {
    id: "financial-stewardship",
    kind: "study",
    title: "Financial Stewardship",
    description:
      "A study a day through the Old Testament on acquiring, sustaining and passing on wealth God's way.",
    days: 194,
  },
  {
    id: "leadership",
    kind: "study",
    title: "Leadership",
    description: "A study a day from Genesis to Jude on leading with God's authority, humility and wisdom.",
    days: 177,
  },
];

export interface Reading {
  ref: string;
  /** The ministry's note on why it is read today. */
  note: string | null;
}

export interface DayVerse {
  /** "The Law", "The Prophets", "The Gospel", "The Church Age" or "End Times", when the lesson names it. */
  label: string | null;
  ref: string;
  /** The ministry's "analytical bridge" from the verse to the day's theme. */
  bridge: string | null;
}

export interface DevotionalDay {
  day: number;
  week: number | null;
  title: string;
  weekTheme: string | null;
  theme: string | null;
  readings: Reading[];
  verses: DayVerse[];
  sections: { heading: string; paragraphs: string[] }[];
}

/** When the day's verses arrive. The first five verses of a lesson fill these. */
export const VERSE_TIMES = [
  { hour: 9, label: "9am" },
  { hour: 12, label: "Noon" },
  { hour: 15, label: "3pm" },
  { hour: 18, label: "6pm" },
  { hour: 21, label: "9pm" },
] as const;

export function getDevotional(id: string | null): DevotionalPlan | undefined {
  return DEVOTIONALS.find((plan) => plan.id === id);
}

const cache = new Map<string, Promise<DevotionalDay>>();

export function loadDevotionalDay(planId: string, day: number): Promise<DevotionalDay> {
  const key = `${planId}/${day}`;
  const existing = cache.get(key);
  if (existing) return existing;
  const request = fetch(`/devotionals/${key}.json`).then((response) => {
    if (!response.ok) {
      cache.delete(key);
      throw new Error(`Could not load day ${day} (${response.status})`);
    }
    return response.json() as Promise<DevotionalDay>;
  });
  cache.set(key, request);
  return request;
}

/** "2026-12-22" for a date, in the reader's own time zone. */
export function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Day 1 on the day it was started, then one more each calendar day, up to the last day. */
export function dayNumber(startedOn: string, today: Date, totalDays: number): number {
  const [y, m, d] = startedOn.split("-").map(Number);
  const start = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const elapsed = Math.floor((now - start) / 86_400_000);
  return Math.min(Math.max(elapsed + 1, 1), totalDays);
}

/**
 * Where a verse reference opens in the reader. A passage that runs into the
 * next chapter, such as "Genesis 27:1-28:22", opens at its start.
 */
export function readerRefFor(ref: string): string {
  const location = parseReference(ref.replace(/-\d+:\d+$/, ""));
  return location ? referenceFor(location.book, location.chapter, location.verses?.start) : ref;
}
