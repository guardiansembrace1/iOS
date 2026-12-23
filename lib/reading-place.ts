import { getBook, referenceFor } from "./bible.ts";
import { createDeviceStore } from "./device-store.ts";

/** The chapter last read, so the reader can carry on from there. */
export interface ReadingPlace {
  slug: string;
  chapter: number;
}

export const lastPlace = createDeviceStore<ReadingPlace | null>(
  "ge.bible.place",
  null,
  (value): value is ReadingPlace | null =>
    value === null ||
    (typeof value === "object" &&
      typeof (value as ReadingPlace).slug === "string" &&
      typeof (value as ReadingPlace).chapter === "number")
);

/**
 * Where "carry on reading" should open the Bible: the chapter last read, or
 * the Bible's cover when nothing has been read yet (or the place is out of date).
 */
export function continueReadingHref(place: ReadingPlace | null): string {
  const book = place ? getBook(place.slug) : undefined;
  if (!place || !book || place.chapter < 1 || place.chapter > book.chapters) return "/bible";
  return `/bible?ref=${encodeURIComponent(referenceFor(book, place.chapter))}`;
}

/** Index of the chosen text size. */
export const textSize = createDeviceStore<number>(
  "ge.bible.size",
  1,
  (value): value is number => Number.isInteger(value)
);
