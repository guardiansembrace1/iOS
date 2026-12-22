/**
 * Builds the devotional plans from the ministry's lessons.
 *
 *   node scripts/devotionals/build.mjs <folder with text/ei and text/guard>
 *
 * The lessons are downloaded as plain text first (see docs/devotionals.md).
 * Writes public/devotionals/<plan>/index.json and one file per day, and lists
 * any Bible reference the app cannot open, so it can be fixed by hand.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseReference } from "../../lib/bible.ts";
import { parseLesson } from "./parse.mjs";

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
