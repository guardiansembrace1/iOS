/** Applying to volunteer, and adding volunteers. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createApply } from "../supabase/functions/volunteer-apply/apply.ts";
import { createInviteVolunteer } from "../supabase/functions/volunteer-invite/invite.ts";

const FORM = {
  full_name: " Nia New ",
  email: "Nia@Example.com",
  phone: "",
  reason: "To help",
  availability: "Weekends",
};

function applySetup(overrides = {}) {
  const saved = [];
  const emails = [];
  const apply = createApply({
    recentCount: async () => 0,
    save: async (application) => void saved.push(application),
    sendEmail: async (email) => emails.push(email) > 0,
    notify: "team@example.com",
    ...overrides,
  });
  return { apply, saved, emails };
}

test("an application is saved and emailed to the team", async () => {
  const { apply, saved, emails } = applySetup();
  assert.deepEqual(await apply(FORM, "ip"), { received: true });
  assert.deepEqual(saved, [
    { full_name: "Nia New", email: "nia@example.com", phone: null, reason: "To help", availability: "Weekends" },
  ]);
  assert.equal(emails[0].to, "team@example.com");
  assert.equal(emails[0].replyTo, "nia@example.com");
  for (const detail of ["Nia New", "To help", "Weekends"]) assert.ok(emails[0].text.includes(detail));
});

test("an application is kept when there is no address or the email fails", async () => {
  const noAddress = applySetup({ notify: undefined });
  await noAddress.apply(FORM, "ip");
  assert.equal(noAddress.saved.length, 1);
  assert.equal(noAddress.emails.length, 0);

  const failing = applySetup({ sendEmail: async () => false });
  assert.deepEqual(await failing.apply(FORM, "ip"), { received: true });
  assert.equal(failing.saved.length, 1);
});

test("incomplete, oversized, excessive and bot applications are not saved", async () => {
  const { apply, saved, emails } = applySetup();
  await assert.rejects(apply({ ...FORM, full_name: " " }, "ip"), { status: 400 });
  await assert.rejects(apply({ ...FORM, email: "nia" }, "ip"), { status: 400 });
  await assert.rejects(apply({ ...FORM, reason: "x".repeat(2001) }, "ip"), { status: 400 });
  assert.deepEqual(await apply({ ...FORM, website: "spam.example" }, "ip"), { received: true });

  const busy = applySetup({ recentCount: async () => 20 });
  await assert.rejects(busy.apply(FORM, "ip"), { status: 429 });
  assert.equal(saved.length + emails.length + busy.saved.length, 0);
});

function inviteSetup(overrides = {}) {
  const calls = [];
  const record = (name, result) => async (...args) => {
    calls.push([name, args[0]]);
    return result;
  };
  const invite = createInviteVolunteer({
    callerIsAdmin: async () => true,
    findAccount: async () => null,
    createInvite: record("createInvite", { userId: "new", link: "https://app/link" }),
    makeVolunteer: record("makeVolunteer"),
    markApproved: record("markApproved"),
    sendEmail: async () => true,
    ...overrides,
  });
  return { invite, calls };
}

const PERSON = { full_name: "Nia New", email: "nia@example.com" };

test("a new person gets an account, the role and an emailed link", async () => {
  const { invite, calls } = inviteSetup();
  assert.deepEqual(await invite({ ...PERSON, request_id: "r1" }), { outcome: "emailed" });
  assert.deepEqual(calls, [
    ["createInvite", "nia@example.com"],
    ["makeVolunteer", "new"],
    ["markApproved", "r1"],
  ]);
});

test("the link is handed back only when the email could not be sent", async () => {
  const { invite } = inviteSetup({ sendEmail: async () => false });
  assert.deepEqual(await invite(PERSON), { outcome: "link", link: "https://app/link" });
});

test("someone with a working account gets the role and no link", async () => {
  const { invite, calls } = inviteSetup({
    findAccount: async () => ({ id: "old", role: "user", confirmed: true }),
    sendEmail: async () => false,
  });
  assert.deepEqual(await invite(PERSON), { outcome: "existing" });
  assert.deepEqual(calls, [["makeVolunteer", "old"]]);
});

test("a volunteer who never used their link can be invited again", async () => {
  const { invite, calls } = inviteSetup({
    findAccount: async () => ({ id: "old", role: "volunteer", confirmed: false }),
  });
  assert.deepEqual(await invite(PERSON), { outcome: "emailed" });
  assert.deepEqual(calls, [["createInvite", "nia@example.com"]]);
});

test("links are never made by non-admins or for admin accounts", async () => {
  const notAdmin = inviteSetup({ callerIsAdmin: async () => false });
  await assert.rejects(notAdmin.invite(PERSON), { status: 403 });
  assert.deepEqual(notAdmin.calls, []);

  for (const role of ["admin", "super_admin"]) {
    const { invite, calls } = inviteSetup({
      findAccount: async () => ({ id: "boss", role, confirmed: false }),
    });
    await assert.rejects(invite(PERSON), { status: 400 });
    assert.deepEqual(calls, []);
  }
});
