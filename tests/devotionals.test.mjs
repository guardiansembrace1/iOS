/** The devotional converter, the day counting, and the built lesson files. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { normalizeRef, parseLesson } from "../scripts/devotionals/parse.mjs";
import { dayNumber, DEVOTIONALS, readerRefFor } from "../lib/devotionals.ts";
import { parseReference } from "../lib/bible.ts";

const EI_LESSON = `SOURCE: /Emotional Intelligence/Week 10: Day 1 (x) Guarding Against the Dead Fly
Day 1 (Psalm 26/53) Guarding Against the Dead Fly
Weekly Theme: Emotional Regulation vs. Folly
1. Opening Prayer
Father, steady me. Amen.
2. Daily Theme Statement
Small moments matter.
3. Primary Ecclesiastes Scripture
Ecclesiastes 10:1-2 (NKJV)
Dead flies putrefy the perfumer's ointment, and so on.
4. Associated Psalm
Psalm 26 — Listen to or sing this Psalm today.
5. Thematic Reflection & Teaching
The Preacher offers a picture.
6. Supporting Scripture Cluster
The Law: Genesis 3:6 (NKJV) "So when the woman saw…" Analytical Bridge: One small act.
The Prophets: Isaiah 6:6–7 (NKJV) "Then one of the seraphim…" Analytical Bridge: God cleanses.
The Gospel: Luke 12:1 (NKJV) "Beware…" Analytical Bridge: A small thing permeates.
The Church Age: 1 Corinthians 5:6 (NKJV) "A little leaven…" Analytical Bridge: Corruption spreads.
The Last Days or End Times: 2 Peter 3:17 (NKJV) "Beware lest…" Analytical Bridge: Watchfulness.
7. Fruit of the Spirit Integration
This week's fruit is Self-Control.
8. Reflection Questions
In Refuge: Who could you repair with?
9. Closing Prayer
Holy Spirit, go with me. Amen.`;

const GUARD_LESSON = `SOURCE: /Guarding/Day 064 — Thursday, June 18, 2026 - The Hidden Treasure
3. SCRIPTURE FOUNDATION PAIR
* Psalm 64 (NKJV) — A petition for preservation.
* Proverbs 2 (NKJV) — Wisdom as hidden treasure.
Psalm Sixty Four Hear my voice, O God, in my meditation; Preserve my life.
5. SUPPORTING SCRIPTURE CLUSTER
* Ephesians 6:16 (NKJV) — Above all, taking the shield of faith.
This addresses the arrows of Psalm 64.
Lamentations 3:22–26 (NKJV) — God's mercies are new, so faithfulness rests on His.
8. CLOSING PRAYER
Amen.`;

test("an EI lesson keeps the ministry's words and the five labelled verses, not the NKJV text", () => {
  const lesson = parseLesson(EI_LESSON, { title: "Guarding Against the Dead Fly" });
  assert.equal(lesson.weekTheme, "Emotional Regulation vs. Folly");
  assert.equal(lesson.theme, "Small moments matter.");
  assert.deepEqual(lesson.readings, [
    { ref: "Ecclesiastes 10:1-2", note: null },
    { ref: "Psalm 26", note: "Listen to or sing this Psalm today." },
  ]);
  assert.deepEqual(
    lesson.verses.map((v) => [v.label, v.ref, v.bridge]),
    [
      ["The Law", "Genesis 3:6", "One small act."],
      ["The Prophets", "Isaiah 6:6-7", "God cleanses."],
      ["The Gospel", "Luke 12:1", "A small thing permeates."],
      ["The Church Age", "1 Corinthians 5:6", "Corruption spreads."],
      ["End Times", "2 Peter 3:17", "Watchfulness."],
    ]
  );
  assert.deepEqual(
    lesson.sections.map((s) => s.heading),
    ["Opening prayer", "Reflection and teaching", "Fruit of the Spirit", "Questions to reflect on", "Closing prayer"]
  );
  assert.doesNotMatch(JSON.stringify(lesson), /putrefy|seraphim|woman saw/);
});

test("a Guarding lesson reads both cluster layouts and drops the chapter text", () => {
  const lesson = parseLesson(GUARD_LESSON, { title: "The Hidden Treasure" });
  assert.deepEqual(lesson.readings.map((r) => r.ref), ["Psalm 64", "Proverbs 2"]);
  assert.deepEqual(lesson.verses, [
    { label: null, ref: "Ephesians 6:16", bridge: "This addresses the arrows of Psalm 64." },
    { label: null, ref: "Lamentations 3:22-26", bridge: "God's mercies are new, so faithfulness rests on His." },
  ]);
  assert.doesNotMatch(JSON.stringify(lesson), /Hear my voice|shield of faith/);
});

test("references are written the way the app's Bible reads them", () => {
  assert.equal(normalizeRef("Lamentations 3:22–26"), "Lamentations 3:22-26");
  assert.equal(normalizeRef("Psalms 23"), "Psalm 23");
  assert.equal(readerRefFor("Genesis 27:1-28:22"), "Genesis 27:1");
  assert.equal(readerRefFor("Isaiah 6:6-7"), "Isaiah 6:6");
});

test("day 1 is the day you start, then one more each calendar day, up to the end", () => {
  const on = (y, m, d) => new Date(y, m - 1, d, 21, 30);
  assert.equal(dayNumber("2026-12-22", on(2026, 12, 22), 84), 1);
  assert.equal(dayNumber("2026-12-22", on(2026, 12, 23), 84), 2);
  assert.equal(dayNumber("2026-12-22", on(2027, 1, 5), 84), 15);
  assert.equal(dayNumber("2026-12-22", on(2027, 12, 1), 84), 84);
  assert.equal(dayNumber("2026-12-22", on(2026, 12, 1), 84), 1);
});

test("every built day exists, opens in the Bible, and has verses for the day", async () => {
  for (const plan of DEVOTIONALS) {
    const dir = new URL(`../public/devotionals/${plan.id}/`, import.meta.url);
    const index = JSON.parse(await readFile(new URL("index.json", dir), "utf8"));
    assert.equal(index.days.length, plan.days, plan.id);
    for (let day = 1; day <= plan.days; day++) {
      const lesson = JSON.parse(await readFile(new URL(`${day}.json`, dir), "utf8"));
      assert.ok(lesson.title, `${plan.id} day ${day} title`);
      if (plan.kind === "devotional") {
        assert.ok(lesson.verses.length >= 3, `${plan.id} day ${day} verses`);
        assert.ok(lesson.readings.length >= 1, `${plan.id} day ${day} readings`);
      }
      assert.ok(lesson.sections.length >= 1, `${plan.id} day ${day} sections`);
      for (const { ref } of [...lesson.readings, ...lesson.verses]) {
        assert.ok(parseReference(readerRefFor(ref)), `${plan.id} day ${day}: ${ref}`);
      }
    }
  }
});
