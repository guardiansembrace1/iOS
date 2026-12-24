import { test } from "node:test";
import assert from "node:assert/strict";
import { afterSignIn, signInHref, signInReason } from "../lib/access.ts";

test("reading, Mission and Give work without an account", () => {
  for (const path of ["/today", "/bible", "/mission", "/give", "/saved", "/privacy", "/sign-in"]) {
    assert.equal(signInReason(path), null, path);
  }
});

test("Ask, plans, devotionals, profile and volunteering ask for an account", () => {
  for (const path of ["/ask", "/plans", "/devotional", "/profile", "/profile/edit", "/serve", "/volunteer-apply", "/manage"]) {
    assert.ok(signInReason(path), path);
  }
  assert.equal(signInReason("/asking"), null, "only whole path segments match");
});

test("after signing in, only paths inside the app are followed", () => {
  assert.equal(afterSignIn("/ask"), "/ask");
  assert.equal(afterSignIn("/devotional?plan=leadership&day=2"), "/devotional?plan=leadership&day=2");
  assert.equal(afterSignIn("https://evil.example"), "/today");
  assert.equal(afterSignIn("//evil.example"), "/today");
  assert.equal(afterSignIn(null), "/today");
  assert.equal(signInHref("/sign-in", "/ask"), "/sign-in?next=%2Fask");
});
