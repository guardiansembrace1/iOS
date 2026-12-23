import { test } from "node:test";
import assert from "node:assert/strict";
import { continueReadingHref } from "../lib/reading-place.ts";

test("finishing a day carries on where the reader left off", () => {
  assert.equal(continueReadingHref({ slug: "john", chapter: 8 }), "/bible?ref=John%208");
  assert.equal(continueReadingHref({ slug: "1-samuel", chapter: 3 }), "/bible?ref=1%20Samuel%203");
});

test("with no place, or one that no longer exists, it opens the Bible's cover", () => {
  assert.equal(continueReadingHref(null), "/bible");
  assert.equal(continueReadingHref({ slug: "john", chapter: 99 }), "/bible");
  assert.equal(continueReadingHref({ slug: "nope", chapter: 1 }), "/bible");
});
