/**
 * Builds the devotional plans and year-long studies from the ministry's lessons.
 *
 *   node scripts/devotionals/build.mjs <folder with text/ei, text/guard, text/finance, text/leadership>
 *
 * The lessons are downloaded as plain text first (see docs/devotionals.md).
 * Writes public/devotionals/<plan>/index.json and one file per day, and lists
 * any Bible reference the app cannot open, so it can be fixed by hand.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOKS, parseReference, referenceFor } from "../../lib/bible.ts";
import { parseLesson, parseStudy, studyPassage } from "./parse.mjs";

const source = process.argv[2];
if (!source) throw new Error("Usage: node scripts/devotionals/build.mjs <materials folder>");
const OUT = new URL("../../public/devotionals/", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");

const PLANS = [
  {
    id: "emotional-intelligence",
    folder: "ei",
    title: "Emotional Intelligence",
    description:
      "84 days through Ecclesiastes, one chapter a week, rebuilding biblical emotional intelligence after hard seasons.",
    // "SOURCE: /Emotional Intelligence/Week 10: Day 1 (…) Guarding Against the Dead Fly"
    pick: (source) => {
      const m = /\/Week (\d+): Day (\d+) \(.*\) (.+)$/.exec(source);
      return m && { order: Number(m[1]) * 10 + Number(m[2]), week: Number(m[1]), title: m[3] };
    },
  },
  {
    id: "guarding-your-spirit",
    folder: "guard",
    title: "Guarding Your Spirit in a Hostile World",
    description: "A Psalm and a Proverb each day, for standing firm with a guarded heart.",
    // "SOURCE: /Guarding …/Day 064 — Thursday, June 18, 2026 - The Hidden Treasure …"
    pick: (source) => {
      const m = /\/Day (\d+)\s*[—–-]+\s*\w+,? \w+ \d+, \d{4}\s*(?:[-–—:]\s*)?(?:Theme:\s*)?(.+?)(?:\.docx)?$/i.exec(source);
      return m && { order: Number(m[1]), week: null, title: titleCase(m[2].trim()) };
    },
  },
];

/** Studies: one a day in Bible order, then the topical ones. No verse reminders. */
const STUDIES = [
  {
    id: "financial-stewardship",
    folder: "finance",
    title: "Financial Stewardship",
    description: "A study a day through the Old Testament on acquiring, sustaining and passing on wealth God's way.",
  },
  {
    id: "leadership",
    folder: "leadership",
    title: "Leadership",
    description: "A study a day from Genesis to Jude on leading with God's authority, humility and wisdom.",
  },
];

function titleCase(text) {
  if (text !== text.toUpperCase()) return text;
  const small = new Set(["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "when", "with"]);
  return text
    .toLowerCase()
    .split(/(\s+|—)/)
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join("")
    .replace(/God'S/g, "God's");
}

const opens = (ref) => parseReference(ref.replace(/-\d+:\d+$/, "")) !== null;

rmSync(OUT, { recursive: true, force: true });
const writePlan = (plan, days) => {
  writeFileSync(
    join(OUT, plan.id, "index.json"),
    JSON.stringify({
      id: plan.id,
      title: plan.title,
      description: plan.description,
      days: days.map((d, i) => ({ day: i + 1, title: d.title })),
    })
  );
};

for (const plan of PLANS) {
  const dir = join(source, "text", plan.folder);
  const lessons = [];
  for (const file of readdirSync(dir)) {
    const text = readFileSync(join(dir, file), "utf8");
    const sourceLine = text.split("\n")[0].replace(/^SOURCE: /, "").trim();
    const picked = plan.pick(sourceLine);
    if (!picked) continue; // weekly compilations and the verse list repeat the daily lessons
    lessons.push({ ...picked, lesson: parseLesson(text, { title: picked.title }) });
  }
  lessons.sort((a, b) => a.order - b.order);

  const problems = [];
  mkdirSync(join(OUT, plan.id), { recursive: true });
  lessons.forEach(({ week, lesson }, i) => {
    const day = i + 1;
    for (const { ref } of [...lesson.readings, ...lesson.verses]) {
      if (!opens(ref)) problems.push(`day ${day}: ${ref}`);
    }
    if (lesson.verses.length < 3) problems.push(`day ${day}: only ${lesson.verses.length} supporting verses`);
    writeFileSync(join(OUT, plan.id, `${day}.json`), JSON.stringify({ day, week, ...lesson }));
  });
  writeFileSync(
    join(OUT, plan.id, "index.json"),
    JSON.stringify({
      id: plan.id,
      title: plan.title,
      description: plan.description,
      days: lessons.map(({ lesson }, i) => ({ day: i + 1, title: lesson.title })),
    })
  );
  console.log(`${plan.title}: ${lessons.length} days`);
  for (const p of problems) console.log("  check", p);
}

for (const plan of STUDIES) {
  const dir = join(source, "text", plan.folder);
  const studies = [];
  for (const file of readdirSync(dir)) {
    const text = readFileSync(join(dir, file), "utf8");
    if (text.length < 400) continue; // a few files in the folder are empty
    const name = text.split("\n")[0].replace(/^SOURCE: \/[^/]+\//, "").replace(/\.docx$/i, "").trim();
    const passage = studyPassage(name, BOOKS);
    const title = (name.includes("_ ") ? name.slice(name.indexOf("_ ") + 2) : name).replace(/_/g, ":").trim();
    studies.push({ name, title, passage, sections: parseStudy(text) });
  }
  const at = (s) => (s.passage ? BOOKS.indexOf(s.passage.book) * 1000 + s.passage.from : 1e9);
  studies.sort((a, b) => at(a) - at(b) || a.name.localeCompare(b.name));

  mkdirSync(join(OUT, plan.id), { recursive: true });
  studies.forEach((study, i) => {
    const { passage } = study;
    const readings = passage
      ? Array.from({ length: passage.to - passage.from + 1 }, (_, k) => ({
          ref: referenceFor(passage.book, passage.from + k),
          note: null,
        }))
      : [];
    writeFileSync(
      join(OUT, plan.id, `${i + 1}.json`),
      JSON.stringify({
        day: i + 1,
        week: null,
        title: study.title,
        weekTheme: passage
          ? `${referenceFor(passage.book, passage.from)}${passage.to > passage.from ? `–${passage.to}` : ""}`
          : "Topical study",
        theme: null,
        readings,
        verses: [],
        sections: study.sections,
      })
    );
  });
  writePlan(plan, studies);
  const topical = studies.filter((s) => !s.passage).length;
  console.log(`${plan.title}: ${studies.length} days (${topical} topical at the end)`);
}
