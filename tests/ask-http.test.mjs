/** The HTTP contract of the `ask` function. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { AskError } from "../supabase/functions/ask/domain/errors.ts";
import { createHandler } from "../supabase/functions/ask/http/handler.ts";

const VALID = { question: "Who was Moses?", pool_slugs: ["protestant-kjv"] };

async function send(body, ask = async () => assert.fail("should not be called"), method = "POST") {
  const handler = createHandler({
    ask,
    identify: async () => ({ userId: null, ip: null }),
    corsHeaders: { "Access-Control-Allow-Origin": "*" },
  });
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  const response = await handler(
    new Request("http://localhost/ask", { method, body: method === "POST" ? raw : undefined })
  );
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  return response;
}

test("returns the documented shape", async () => {
  const citation = { ref: "John 3:16-19", pool: "protestant-kjv" };
  const response = await send({ ...VALID, passage_ref: "John 3:16" }, async (question) => {
    assert.deepEqual(question, {
      question: "Who was Moses?",
      passageRef: "John 3:16",
      poolSlugs: ["protestant-kjv"],
    });
    return {
      answer: "A.",
      citations: [{ ...citation, poolName: "KJV" }],
      refused: false,
      crisis: false,
      questionsLeft: 12,
    };
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    answer: "A.",
    citations: [{ ...citation, pool_name: "KJV" }],
    refused: false,
    crisis: false,
    questions_left_today: 12,
  });
});

test("rejects bad input with a clear 400", async () => {
  for (const body of [
    "not json",
    "null",
    { ...VALID, question: "  " },
    { ...VALID, pool_slugs: [] },
    { ...VALID, pool_slugs: undefined },
    { ...VALID, passage_ref: 'John 3"><system>' },
  ]) {
    const response = await send(body);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "invalid_request");
  }
});

test("rate limiting is a 429 with Retry-After", async () => {
  const response = await send(VALID, async () => {
    throw new AskError("rate_limited", "Please try again later.", 90);
  });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "90");
});

test("unexpected failures do not leak details", async (t) => {
  t.mock.method(console, "error", () => {});
  const response = await send(VALID, async () => {
    throw new Error("secret detail");
  });
  assert.equal(response.status, 503);
  assert.ok(!(await response.text()).includes("secret detail"));
});

test("answers the CORS preflight", async () => {
  assert.equal((await send(null, undefined, "OPTIONS")).status, 200);
});
