/**
 * Finds chapter references such as "John 3" or "1 John 4:8" in text.
 *
 * It knows no list of books, because pools have different canons. A match that
 * is not a real chapter ("top 10") simply finds nothing when it is looked up.
 */

const MAX_CHAPTERS = 3;

// A 1-3 before another word is usually the book's own number ("Is 1 John 4"),
// so it is not read as a chapter unless a joining word follows.
const CHAPTER =
  /\b((?:[1-3]\s+)?[a-z]+(?:\s+of\s+[a-z]+)?)\s+(\d{1,3})(?!\d|\s+(?!(?:and|or|to|through|verses?|v)\b)[a-z]+\s+\d)/gi;

function titleCase(name: string): string {
  return name
    .toLowerCase()
    .split(/\s+/)
    .map((word) => (word === "of" ? word : word[0].toUpperCase() + word.slice(1)))
    .join(" ");
}

/** Chapter refs spelled as stored in metadata.chapter_ref, without repeats. */
export function chapterRefsIn(text: string): string[] {
  const refs = [...text.matchAll(CHAPTER)].map(([, name, chapter]) => {
    const book = titleCase(name);
    return `${book === "Psalms" ? "Psalm" : book} ${Number(chapter)}`;
  });
  return [...new Set(refs)].slice(0, MAX_CHAPTERS);
}
