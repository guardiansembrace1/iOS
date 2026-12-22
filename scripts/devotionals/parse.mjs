/**
 * Turns one devotional lesson, as plain text exported from the ministry's
 * Google Docs and Word files, into the data the app shows.
 *
 * The lessons quote the NKJV, which is not public domain. Verse text is left
 * out here: the app shows each reference in the KJV from its own Bible. The
 * ministry's own words (prayers, teaching, summaries, bridges) are kept.
 */

/** The five sections of the Bible each daily verse comes from, in EI lessons. */
export const CLUSTER_LABELS = ["The Law", "The Prophets", "The Gospel", "The Church Age", "End Times"];

const SECTION_NAMES = {
  "opening prayer": "Opening prayer",
  "daily theme statement": "Today's theme",
  "primary ecclesiastes scripture": "Scripture",
  "associated psalm": "Psalm for today",
  "scripture foundation pair": "Scripture",
  "thematic reflection & teaching": "Reflection and teaching",
  "supporting scripture cluster": "Supporting scripture",
  "fruit of the spirit integration": "Fruit of the Spirit",
  "reflection questions": "Questions to reflect on",
  "reflection & application questions": "Questions to reflect on",
  "closing prayer": "Closing prayer",
};

/** A heading line such as "6. Supporting Scripture Cluster" or "CLOSING PRAYER". */
function headingOf(line) {
  const bare = line
    .replace(/^\d+\.\s*/, "")
    .replace(/:.*$/, "")
    .trim()
    .toLowerCase();
  return SECTION_NAMES[bare] ? bare : null;
}

const BOOK = String.raw`(?:[1-3] )?[A-Z][A-Za-z]+(?: of [A-Z][a-z]+)?`;
const REF = String.raw`${BOOK} \d+(?:[:.]\d+(?:\s*[-–—]\s*\d+(?::\d+)?)?)?`;
const REF_LINE = new RegExp(String.raw`^\*?\s*(${REF})\s*\((?:NKJV|KJV|NIV|ESV|NLT)\)\s*[-–—:]?\s*(.*)$`);

/** "Lamentations 3:22–26" -> "Lamentations 3:22-26"; "Psalms 23" -> "Psalm 23". */
export function normalizeRef(ref) {
  return ref
    .replace(/\s*[–—]\s*/g, "-")
    .replace(/\s*-\s*/g, "-")
    .replace(/^Psalms /, "Psalm ")
    .replace(/^Song of Songs /, "Song of Solomon ")
    .replace(/(\d)\.(\d)/, "$1:$2")
    .trim();
}

const clean = (text) => text.replace(/\uFEFF/g, "").replace(/[ \t]+/g, " ").trim();

/** Splits a lesson into its titled sections. Lines before the first heading are the header. */
export function splitSections(text) {
  const header = [];
  const sections = [];
  for (const raw of text.split("\n")) {
    const line = clean(raw);
    if (!line || /^SOURCE:/.test(line) || /^_+$/.test(line)) continue;
    const key = headingOf(line);
    if (key) {
      // "Fruit of the Spirit Integration: Self-Control" keeps its fruit as the first line.
      const rest = line.includes(":") && !/^\d+\./.test(line) ? clean(line.split(":").slice(1).join(":")) : "";
      sections.push({ key, lines: rest ? [rest] : [] });
    } else if (sections.length) {
      sections.at(-1).lines.push(line);
    } else {
      header.push(line);
    }
  }
  return { header, sections };
}

/**
 * Scripture sections keep each reference and the ministry's summary of it,
 * and drop the verse text that follows.
 */
export function scriptureRefs(lines) {
  const refs = [];
  for (const line of lines) {
    const match = REF_LINE.exec(line);
    if (match) refs.push({ ref: normalizeRef(match[1]), note: clean(match[2]) || null });
  }
  return refs;
}

/** EI clusters: "The Law: Genesis 3:6 (NKJV) "…" Analytical Bridge: …". */
function labelledCluster(lines) {
  const verses = [];
  for (const line of lines) {
    const label = CLUSTER_LABELS.find((l) =>
      line.toLowerCase().startsWith(l === "End Times" ? "the last days" : l.toLowerCase())
    ) ?? (line.toLowerCase().startsWith("end times") ? "End Times" : null);
    if (!label) continue;
    const afterLabel = line.slice(line.indexOf(":") + 1).trim();
    const ref = new RegExp(`^(${REF})`).exec(afterLabel)?.[1];
    const bridge = /Analytical Bridge:\s*(.*)$/i.exec(line)?.[1];
    if (ref) verses.push({ label, ref: normalizeRef(ref), bridge: bridge ? clean(bridge) : null });
  }
  return verses;
}

/**
 * Guarding clusters come two ways: "Ref (NKJV) — note with a short quote" on
 * one line, or "* Ref (NKJV) — verse text" with the bridge on the next line.
 */
function unlabelledCluster(lines) {
  const verses = [];
  for (let i = 0; i < lines.length; i++) {
    const match = REF_LINE.exec(lines[i]);
    if (!match) continue;
    const next = lines[i + 1];
    const bridgeOnNextLine = next !== undefined && !REF_LINE.exec(next);
    verses.push({
      label: null,
      ref: normalizeRef(match[1]),
      bridge: clean(bridgeOnNextLine ? next : match[2]) || null,
    });
  }
  return verses;
}

export function supportingVerses(lines) {
  const labelled = labelledCluster(lines);
  return labelled.length ? labelled : unlabelledCluster(lines);
}

/** The whole lesson. `title` comes from the file name, which is the most reliable place. */
export function parseLesson(text, { title }) {
  const { header, sections } = splitSections(text);
  const get = (...keys) => sections.find((s) => keys.includes(s.key))?.lines ?? [];

  const theme = get("daily theme statement").join(" ");
  const weekTheme = /^Weekly Theme:\s*(.*)$/m.exec(text)?.[1]?.trim() ?? null;
  const readings = [
    ...scriptureRefs(get("primary ecclesiastes scripture", "scripture foundation pair")),
  ];
  // Some lessons give the pair in the header instead: "Psalm 1:1–6 (NKJV) | Proverbs 1:1–7 (NKJV)".
  if (!readings.length) readings.push(...scriptureRefs(header.flatMap((line) => line.split("|"))));
  const psalmLine = get("associated psalm")[0];
  if (psalmLine) {
    const match = /^(Psalms? \d+)\s*[-–—]\s*(.*)$/.exec(psalmLine);
    if (match) readings.push({ ref: normalizeRef(match[1]), note: clean(match[2]) });
  }

  const prose = (key, heading) => {
    const lines = get(key);
    return lines.length ? { heading: SECTION_NAMES[heading ?? key], paragraphs: lines } : null;
  };

  return {
    title,
    weekTheme,
    theme: theme || null,
    readings,
    verses: supportingVerses(get("supporting scripture cluster")),
    sections: [
      prose("opening prayer"),
      prose("thematic reflection & teaching"),
      prose("fruit of the spirit integration"),
      sections.some((s) => s.key === "reflection questions")
        ? prose("reflection questions")
        : prose("reflection & application questions"),
      prose("closing prayer"),
    ].filter(Boolean),
  };
}

// --- studies (Financial Stewardship, Leadership) -------------------------------

/**
 * Where a study sits in the Bible, from its file name: "Genesis 1-4_ From …",
 * "Psalms 13–16_ …", "Lessons from Joshua 21-24_ …" or a whole book, "James_ …".
 * Null for a topical study.
 */
export function studyPassage(name, books) {
  const byName = (raw) => {
    const n = raw.replace(/^Psalms?$/, "Psalm").replace(/^Song of Songs$/, "Song of Solomon");
    return books.find((b) => b.name === n || (b.slug === "psalms" && n === "Psalm"));
  };
  const range = /((?:[1-3] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)?)\s*(?:Chapters?|Ch\.?)?\s*(\d+)(?:\s*[-–—]\s*(\d+))?/g;
  for (const m of name.matchAll(range)) {
    const book = byName(m[1]);
    if (!book) continue;
    const from = Number(m[2]);
    const to = Math.min(Number(m[3] ?? m[2]), book.chapters);
    if (from >= 1 && from <= to) return { book, from, to };
  }
  const whole = /^((?:[1-3] )?[A-Z][a-z]+)_/.exec(name);
  const book = whole && byName(whole[1]);
  return book ? { book, from: 1, to: book.chapters } : null;
}

const QUOTE_AFTER_REF = /([\d)])\s*[–—:-]?\s*["“][^"”]{12,}["”]\.?/g;

/**
 * A study as titled sections. Bible quotes that follow a reference are left
 * out, keeping the reference; the reader opens the KJV from today's reading.
 */
export function parseStudy(text) {
  const lines = text
    .split("\n")
    .map(clean)
    .filter((line) => line && !/^SOURCE:/.test(line) && !/^_+$/.test(line))
    .map((line) => line.replace(QUOTE_AFTER_REF, "$1").trim())
    .filter(Boolean);

  // A line that is only a reference, such as "Genesis 1:1-3" or
  // "Supporting Verse (Poetic Books – Psalm 33:9)", is text, not a heading.
  const isReference = (line) =>
    new RegExp(`^(?:${REF})$`).test(line) || /\b\d+:\d+/.test(line);
  const isHeading = (line) =>
    line.length <= 90 &&
    !isReference(line) &&
    !/[.!?:;,"”]$/.test(line) &&
    /^[A-Z0-9"“]/.test(line) &&
    line.split(" ").length <= 14;

  const sections = [];
  for (const line of lines) {
    if (isHeading(line) || !sections.length) {
      sections.push({ heading: isHeading(line) ? line : "", paragraphs: isHeading(line) ? [] : [line] });
    } else {
      sections.at(-1).paragraphs.push(line);
    }
  }
  // A heading followed by another heading is folded into the next one.
  return sections.filter((s) => s.paragraphs.length);
}
