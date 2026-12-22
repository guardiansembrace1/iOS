/** How OpenAI's replies become drafts. Nothing is sent: fetch is replaced. */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createOpenAIWriter } from "../supabase/functions/ask/infrastructure/openai-writer.ts";

const realFetch = globalThis.fetch;
afterEach(() => void (globalThis.fetch = realFetch));

/** Replies in turn, and records the requests. */
function replyWith(...replies) {
  const sent = [];
  globalThis.fetch = async (url, options) => {
    sent.push({ url, ...options, body: JSON.parse(options.body) });
    const { status = 200, body } = replies[sent.length - 1];
    return Response.json(body, { status });
  };
  return sent;
}

const reply = (...content) => ({
  body: { status: "completed", output: [{ type: "reasoning" }, { type: "message", content }] },
});
const draft = (value) => reply({ type: "output_text", text: JSON.stringify(value) });

const ask = () =>
  createOpenAIWriter(() => "test-key").write({
    question: "Who was Moses?",
    passageRef: null,
    passages: [{ ref: "Exodus 2:10", text: "She called his name Moses", pool: { id: "1", name: "KJV" } }],
  });

test("sends the passages and returns the answer", async () => {
  const sent = replyWith(draft({ status: "answered", answer: "He was drawn out of the water [1]." }));
  assert.deepEqual(await ask(), { status: "answered", text: "He was drawn out of the water [1]." });
  assert.equal(sent[0].headers.Authorization, "Bearer test-key");
  assert.equal(sent[0].body.store, false);
  assert.match(sent[0].body.input, /called his name Moses[^]*Who was Moses\?/);
});

test("passes on crisis and not-found, without any text", async () => {
  for (const status of ["crisis", "not_in_passages"]) {
    replyWith(draft({ status, answer: "ignored" }));
    assert.deepEqual(await ask(), { status });
  }
});

test("a declined question counts as not found", async () => {
  replyWith(reply({ type: "refusal", refusal: "No." }));
  assert.deepEqual(await ask(), { status: "not_in_passages" });
  replyWith({ body: { status: "incomplete", incomplete_details: { reason: "content_filter" }, output: [] } });
  assert.deepEqual(await ask(), { status: "not_in_passages" });
});

test("an answer that was cut off is an error", async () => {
  replyWith({ body: { status: "incomplete", incomplete_details: { reason: "max_output_tokens" }, output: [] } });
  await assert.rejects(ask(), /stopped early: max_output_tokens/);
});

test("tries again when OpenAI is busy, but not when the key is wrong", async () => {
  const busy = replyWith({ status: 503, body: {} }, draft({ status: "crisis", answer: "" }));
  assert.deepEqual(await ask(), { status: "crisis" });
  assert.equal(busy.length, 2);

  const wrongKey = replyWith({ status: 401, body: { error: { code: "invalid_api_key", message: "test-key" } } });
  await assert.rejects(ask(), { message: "OpenAI replied 401 invalid_api_key" });
  assert.equal(wrongKey.length, 1);
});
