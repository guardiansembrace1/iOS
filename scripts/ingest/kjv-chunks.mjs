/**
 * Turns KJV chapters into the passages the Ask feature retrieves.
 *
 * Pure: no network and no file access, so the chunking rules can be tested on
 * their own. References and verse parsing come from lib/bible.ts, which means a
 * cited ref is always spelled the way the reader spells it.
 */
import { createHash } from "node:crypto";
import { parseVerse, referenceFor, verseText } from "../../lib/bible.ts";

const TARGET_VERSES = 4;

/**
 * Splits `count` verses into even, consecutive runs of three to five. Chapters
 * shorter than three verses (Psalm 117) stay whole.
 *
 * @param {number} count
 * @returns {{ start: number, end: number }[]} 1-based, inclusive
 */
export function verseGroups(count) {
  const groups = Math.max(1, Math.round(count / TARGET_VERSES));
  const base = Math.floor(count / groups);
  const longer = count % groups;

  let start = 1;
  return Array.from({ length: groups }, (_, i) => {
    const end = start + base + (i < longer ? 1 : 0) - 1;
    const group = { start, end };
    start = end + 1;
    return group;
  });
}

/**
 * @param {import("../../lib/bible.ts").Book} book
 * @param {number} chapter
 * @param {string[]} rawVerses as stored in public/bible/<slug>.json
 */
export function chunkChapter(book, chapter, rawVerses) {
  const verses = rawVerses.map((raw, i) => verseText(parseVerse(i + 1, raw)).trim());
  const chapterRef = referenceFor(book, chapter);

  return verseGroups(verses.length).map(({ start, end }) => {
    const group = verses.slice(start - 1, end);
    const ref = start === end ? `${chapterRef}:${start}` : `${chapterRef}:${start}-${end}`;

    // The numbered text is what the model and the reader see. The embedding
    // gets the chapter for context, without verse numbers to add noise.
    const text = group.map((verse, i) => `${start + i} ${verse}`).join(" ");
    const embeddingInput = `${chapterRef}. ${group.join(" ")}`;

    return {
      ref,
      text,
      embeddingInput,
      metadata: {
        chapter_ref: chapterRef,
        book: book.slug,
        chapter,
        verse_start: start,
        verse_end: end,
        content_hash: createHash("sha256").update(`${text}\n${embeddingInput}`).digest("hex"),
      },
    };
  });
}
