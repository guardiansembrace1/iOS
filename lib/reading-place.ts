import { createDeviceStore } from "./device-store";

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

/** Index of the chosen text size. */
export const textSize = createDeviceStore<number>(
  "ge.bible.size",
  1,
  (value): value is number => Number.isInteger(value)
);
