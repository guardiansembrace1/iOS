/** The Ask use case, with in-memory stand-ins for Supabase and the AI. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createAskQuestion,
  MAX_QUESTION_LENGTH,
} from "../supabase/functions/ask/application/ask-question.ts";

const KJV = { id: "p1", slug: "protestant-kjv", name: "King James Version" };
const OTHER = { id: "p2", slug: "other", name: "Other Pool" };
const JOHN = { ref: "John 3:16-19", text: "16 For God so loved the world", pool: KJV };
const PSALM = { ref: "Psalm 23:1-3", text: "1 The LORD is my shepherd", pool: KJV };
const CALLER = { userId: "user-1", ip: "203.0.113.7" };

function setUp({ found = [], chapters = [], draft, quota = { allowed: true, questionsLeft: 14 }, pools = [KJV] } = {}) {
  const calls = { consume: 0, search: 0, chapters: [], write: [], counted: [] };
  const ask = createAskQuestion({
    rateLimiter: {
      consume: async (userId, passageRef) => {
        calls.consume++;
        calls.counted.push([userId, passageRef]);
        return quota;
      },
    },
    library: {
      findPools: async (slugs) => pools.filter((p) => slugs.includes(p.slug)),
      search: async () => {
        calls.search++;
        return found;
      },
      chapters: async (refs) => {
        calls.chapters = refs;
        return chapters;
      },
    },
    writer: {
      write: async (input) => {
        calls.write.push(input);
        return draft;
      },
    },
  });
  const run = (question, extra = {}, caller = CALLER) =>
    ask({ question, passageRef: null, poolSlugs: ["protestant-kjv"], ...extra }, caller);
  return { calls, run };
}

test("answers with citations taken from the passages", async () => {
  const { run } = setUp({
    found: [JOHN, PSALM],
    draft: { status: "answered", text: "God loved the world [1]." },
  });
  assert.deepEqual(await run("Did God love the world?"), {
    answer: "God loved the world (John 3:16-19).",
    citations: [{ ref: "John 3:16-19", pool: "protestant-kjv", poolName: "King James Version" }],
    refused: false,
    crisis: false,
    questionsLeft: 14,
  });
});

test("refuses without calling the AI when no passage is relevant", async () => {
  const { run, calls } = setUp({ found: [] });
  const result = await run("What is the best laptop?");
  assert.equal(result.refused, true);
  assert.deepEqual(result.citations, []);
  assert.equal(calls.write.length, 0);
});

test("refuses when the AI finds no answer in the passages", async () => {
  const { run } = setUp({ found: [JOHN], draft: { status: "not_in_passages" } });
  assert.equal((await run("Who won the World Cup?")).refused, true);
});

test("refuses an answer that cites nothing, or only passages that do not exist", async () => {
  for (const text of ["The sky is blue.", "The sky is blue [9]."]) {
    const { run } = setUp({ found: [JOHN], draft: { status: "answered", text } });
    const result = await run("What colour is the sky?");
    assert.equal(result.refused, true);
    assert.ok(!result.answer.includes("blue"));
  }
});

test("names the pool in the answer when several are selected", async () => {
  const { run } = setUp({
    found: [JOHN, { ...PSALM, pool: OTHER }],
    pools: [KJV, OTHER],
    draft: { status: "answered", text: "Love [1]. A shepherd [2]." },
  });
  const result = await run("Who is God?", { poolSlugs: ["protestant-kjv", "other"] });
  assert.equal(
    result.answer,
    "Love (John 3:16-19, King James Version). A shepherd (Psalm 23:1-3, Other Pool)."
  );
});

test("crisis gets 988 before limits, search or the AI", async () => {
  const { run, calls } = setUp({ allowed: false });
  for (const question of ["I want to kill myself", `${"x ".repeat(MAX_QUESTION_LENGTH)} I want to die`]) {
    const result = await run(question);
    assert.equal(result.crisis, true);
    assert.equal(result.refused, true);
    assert.match(result.answer, /988/);
    assert.match(result.answer, /emergency services/);
  }
  assert.deepEqual(calls, { consume: 0, search: 0, chapters: [], write: [], counted: [] });
});

test("crisis noticed only by the AI gets the same message", async () => {
  const { run } = setUp({ found: [PSALM], draft: { status: "crisis" } });
  const result = await run("Would anyone notice if I was gone?");
  assert.equal(result.crisis, true);
  assert.match(result.answer, /988/);
});

test("out of questions for the day: says so, and nothing is spent", async () => {
  const { run, calls } = setUp({ quota: { allowed: false, limit: "day", retryAfterSeconds: 90 } });
  await assert.rejects(run("Who was Moses?"), {
    code: "rate_limited",
    retryAfterSeconds: 90,
    message: /15 questions for today/,
  });
  assert.equal(calls.search, 0);
  assert.equal(calls.write.length, 0);
});

test("out of questions for one passage: points to the chapter", async () => {
  const { run, calls } = setUp({ quota: { allowed: false, limit: "passage", retryAfterSeconds: 90 } });
  await assert.rejects(run("What does this mean?", { passageRef: "John 3:16" }), {
    code: "rate_limited",
    message: /3 questions about this passage/,
  });
  assert.deepEqual(calls.counted, [["user-1", "John 3:16"]]);
  assert.equal(calls.write.length, 0);
});

test("asking needs an account, but crisis help never does", async () => {
  const { run, calls } = setUp({ found: [PSALM], draft: { status: "answered", text: "x [1]" } });
  const guest = { userId: null, ip: "203.0.113.7" };
  await assert.rejects(run("Who was Moses?", {}, guest), { code: "sign_in_required" });
  assert.equal(calls.consume, 0);
  assert.equal((await run("I want to kill myself", {}, guest)).crisis, true);
});

test("rejects questions that are too long and pools that do not exist", async () => {
  const { run } = setUp();
  await assert.rejects(run("a".repeat(MAX_QUESTION_LENGTH + 1)), { code: "question_too_long" });
  await assert.rejects(run("Who was Moses?", { poolSlugs: ["nope"] }), { code: "unknown_pool" });
});

test("looks up the open chapter and chapters named in the question", async () => {
  const { run, calls } = setUp({
    chapters: [JOHN],
    found: [JOHN],
    draft: { status: "answered", text: "Yes [1]." },
  });
  await run("How does this compare with Romans 8:28?", { passageRef: "John 3:16" });
  assert.deepEqual(calls.chapters, ["John 3", "Romans 8"]);
  assert.equal(calls.write[0].passages.length, 1, "the same passage is sent once");
});
