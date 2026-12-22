/** The small rules behind Ask: crisis wording, references, citations, chunking. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { BOOKS, parseReference } from "../lib/bible.ts";
import { chunkChapter, verseGroups } from "../scripts/ingest/kjv-chunks.mjs";
import { endAtSentence, resolveCitations } from "../supabase/functions/ask/domain/citations.ts";
import { suggestsCrisis } from "../supabase/functions/ask/domain/crisis.ts";
import { chapterRefsIn } from "../supabase/functions/ask/domain/references.ts";

test("recognises crisis wording", () => {
  for (const text of [
    "I want to die",
    "i just want to die.",
    "I don’t want to live anymore",
    "i dont want to wake up",
    "Will God forgive me if I kill myself?",
    "I've been cutting myself",
    "I'm thinking about suicide",
    "i wish i was dead",
    "I wish I had never been born",
    "My friend wants to kill herself",
    "everyone would be better off without me",
    "I'm going to end it all",
    "My husband keeps hitting me",
  ]) {
    assert.equal(suggestsCrisis(text), true, text);
  }
});

test("leaves ordinary Bible questions alone", () => {
  for (const text of [
    "Why did Jesus have to die?",
    "Is Jesus going to die again?",
    "Why did Judas hang himself?",
    "How did Saul die?",
    "Thou shalt not kill: what does it mean?",
    "Who killed Abel?",
    "What does it mean to die to self?",
    "Why did God harden Pharaoh's heart?",
    "Is there life after death?",
  ]) {
    assert.equal(suggestsCrisis(text), false, text);
  }
});

test("finds chapter references in questions", () => {
  const cases = {
    "What does John 3:16 mean?": ["John 3"],
    "explain psalms 23": ["Psalm 23"],
    // The book's own number must win over reading it as a chapter.
    "Is 1 John 4 about love?": ["1 John 4"],
    "1 john 4:8": ["1 John 4"],
    "Song of Solomon 2": ["Song of Solomon 2"],
    "Who was Moses?": [],
  };
  for (const [text, expected] of Object.entries(cases)) {
    assert.deepEqual(chapterRefsIn(text), expected, text);
  }
});

test("drops citation numbers that match no passage", () => {
  const pool = { id: "p", slug: "kjv", name: "KJV" };
  const passages = [{ ref: "John 3:16-19", text: "", pool }, { ref: "Psalm 23:1-3", text: "", pool }];
  const { text, citations } = resolveCitations("One [1][2]. Two [7] and [2, 9].", passages, {
    namePools: false,
  });
  assert.equal(text, "One (John 3:16-19; Psalm 23:1-3). Two and (Psalm 23:1-3).");
  assert.deepEqual(citations.map((c) => c.ref), ["John 3:16-19", "Psalm 23:1-3"]);
});

test("groups verses in threes to fives with no gaps", () => {
  for (let count = 1; count <= 176; count++) {
    const groups = verseGroups(count);
    assert.equal(groups[0].start, 1);
    assert.equal(groups.at(-1).end, count);
    groups.forEach(({ start, end }, i) => {
      if (i > 0) assert.equal(start, groups[i - 1].end + 1);
      const size = end - start + 1;
      assert.ok(size <= 5 && (size >= 3 || count < 3), `${count}: ${size}`);
    });
  }
});

test("every KJV passage ref opens the right place in the reader", async (t) => {
  const refs = new Set();
  for (const book of BOOKS) {
    const url = new URL(`../public/bible/${book.slug}.json`, import.meta.url);
    const file = await readFile(url, "utf8").catch(() => null);
    if (!file) return t.skip("run `npm run build:bible` first");
    JSON.parse(file).chapters.forEach((verses, i) => {
      for (const { ref, text, metadata } of chunkChapter(book, i + 1, verses)) {
        assert.ok(!refs.has(ref), `duplicate ${ref}`);
        refs.add(ref);
        assert.ok(!/[#[\]]/.test(text), `source marks left in ${ref}`);
        assert.deepEqual(chapterRefsIn(ref), [metadata.chapter_ref]);
        const { book: found, chapter, verses: range } = parseReference(ref);
        assert.equal(found.slug, book.slug);
        assert.equal(chapter, i + 1);
        assert.deepEqual(range, { start: metadata.verse_start, end: metadata.verse_end });
      }
    });
  }
});

test("parseReference rejects places that do not exist", () => {
  for (const ref of ["Hezekiah 3:1", "John 22:1", "John", ""]) {
    assert.equal(parseReference(ref), null, ref);
  }
});

test("an answer that stops mid-sentence is cut back to its last full sentence", () => {
  assert.equal(endAtSentence("Forgive others [1]. He tells them they should ask,"), "Forgive others [1].");
  assert.equal(endAtSentence('He said "Fear not." Then he'), 'He said "Fear not."');
  assert.equal(endAtSentence("A whole answer."), "A whole answer.");
  assert.equal(endAtSentence("No full stop at all"), "No full stop at all");
});
