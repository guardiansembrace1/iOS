import { BOOKS, referenceFor, type Book } from "./bible.ts";

/** Reading plans: a list of chapters, spread evenly over a number of days. */
export interface Plan {
  id: string;
  title: string;
  description: string;
  days: number;
  /** Chapter references in reading order, such as "John 1". */
  chapters: string[];
}

function chaptersOf(include: (book: Book) => boolean): string[] {
  return BOOKS.filter(include).flatMap((book) =>
    Array.from({ length: book.chapters }, (_, i) => referenceFor(book, i + 1))
  );
}

export const PLANS: Plan[] = [
  {
    id: "john-21",
    title: "The Gospel of John",
    description: "A chapter a day. A good place to begin.",
    days: 21,
    chapters: chaptersOf((book) => book.slug === "john"),
  },
  {
    id: "proverbs-31",
    title: "A month of Proverbs",
    description: "A chapter of wisdom each day.",
    days: 31,
    chapters: chaptersOf((book) => book.slug === "proverbs"),
  },
  {
    id: "psalms-30",
    title: "Psalms in 30 days",
    description: "Five psalms a day, for prayer and praise.",
    days: 30,
    chapters: chaptersOf((book) => book.slug === "psalms"),
  },
  {
    id: "new-testament-90",
    title: "The New Testament in 90 days",
    description: "About three chapters a day.",
    days: 90,
    chapters: chaptersOf((book) => book.testament === "NT"),
  },
  {
    id: "bible-365",
    title: "The Bible in a year",
    description: "Three or four chapters a day, Genesis to Revelation.",
    days: 365,
    chapters: chaptersOf(() => true),
  },
];

/** The chapters for a day, counting from 1. */
export function readingsFor({ chapters, days }: Plan, day: number): string[] {
  const upTo = (d: number) => Math.round((d * chapters.length) / days);
  return chapters.slice(upTo(day - 1), upTo(day));
}
