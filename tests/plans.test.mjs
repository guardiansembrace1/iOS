import assert from "node:assert/strict";
import { test } from "node:test";
import { PLANS, readingsFor } from "../lib/plans.ts";

test("every plan covers each chapter once, in order, with something to read each day", () => {
  for (const plan of PLANS) {
    const days = Array.from({ length: plan.days }, (_, i) => readingsFor(plan, i + 1));
    assert.ok(days.every((readings) => readings.length > 0), plan.id);
    assert.deepEqual(days.flat(), plan.chapters, plan.id);
  }
  assert.equal(PLANS.find((plan) => plan.id === "bible-365").chapters.length, 1189);
});
