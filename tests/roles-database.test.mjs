/** Who can do what, checked against the real role migrations on PGlite. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = ["20261211010000_rbac.sql", "20261211020000_volunteers.sql"].map(
  (file) => new URL(`../supabase/migrations/${file}`, import.meta.url)
);
const ID = {
  sam: "00000000-0000-0000-0000-000000000001",
  ada: "00000000-0000-0000-0000-000000000002",
  uma: "00000000-0000-0000-0000-000000000003",
  vic: "00000000-0000-0000-0000-000000000004",
};
const FORBIDDEN = { code: "42501" };

let db;

beforeEach(async () => {
  db = await PGlite.create();
  // The parts of Supabase the migrations rely on.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email varchar(255), raw_user_meta_data jsonb, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
  `);
  for (const migration of MIGRATIONS) await db.exec(await readFile(migration, "utf8"));
  await db.exec(`
    insert into auth.users values
      ('${ID.sam}', 'sam@example.com', '{"full_name": "Sam Super"}', now()),
      ('${ID.ada}', 'ada@example.com', '{"full_name": "Ada Admin"}', now()),
      ('${ID.uma}', 'uma@example.com', null, null),
      ('${ID.vic}', 'vic@example.com', null, now());
    insert into public.user_roles (user_id, role)
    values ('${ID.sam}', 'super_admin'), ('${ID.ada}', 'admin'), ('${ID.vic}', 'volunteer');
  `);
});

async function as(person, sql, params) {
  await db.exec(`set test.uid = '${ID[person] ?? ""}'`);
  await db.exec(`set role ${person === "guest" ? "anon" : "authenticated"}`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec("reset role");
  }
}

const setRole = (by, target, role) => as(by, "select set_user_role($1, $2)", [ID[target], role]);
const hasRole = async (person, role) =>
  (await as(person, "select has_role($1) as yes", [role]))[0].yes;

test("each role includes the ones below it, and no row means user", async () => {
  const held = async (person) =>
    [
      await hasRole(person, "user"),
      await hasRole(person, "volunteer"),
      await hasRole(person, "admin"),
      await hasRole(person, "super_admin"),
    ];
  assert.deepEqual(await held("uma"), [true, false, false, false]);
  assert.deepEqual(await held("vic"), [true, true, false, false]);
  assert.deepEqual(await held("ada"), [true, true, true, false]);
  assert.deepEqual(await held("sam"), [true, true, true, true]);
});

test("only super admins can make and remove admins", async () => {
  await assert.rejects(setRole("uma", "uma", "super_admin"), FORBIDDEN);
  await assert.rejects(setRole("ada", "ada", "super_admin"), FORBIDDEN);
  await assert.rejects(setRole("ada", "uma", "admin"), FORBIDDEN);
  await assert.rejects(setRole("guest", "uma", "admin"), FORBIDDEN);

  await setRole("sam", "uma", "admin");
  assert.equal(await hasRole("uma", "admin"), true);
  await setRole("sam", "uma", "user");
  assert.equal(await hasRole("uma", "admin"), false);
});

test("nobody can write to the table directly, not even a super admin", async () => {
  for (const person of ["guest", "uma", "ada", "sam"]) {
    await assert.rejects(
      as(person, "insert into user_roles (user_id, role) values ($1, 'super_admin')", [ID.uma]),
      FORBIDDEN
    );
    await assert.rejects(as(person, "update user_roles set role = 'super_admin'"), FORBIDDEN);
    await assert.rejects(as(person, "delete from user_roles"), FORBIDDEN);
  }
});

test("people see only their own role", async () => {
  assert.deepEqual(await as("ada", "select user_id from user_roles"), [{ user_id: ID.ada }]);
  assert.deepEqual(await as("uma", "select user_id from user_roles"), []);
  await assert.rejects(as("guest", "select * from user_roles"), FORBIDDEN);
});

test("the people list is for admins, highest role first, and can be searched", async () => {
  await assert.rejects(as("uma", "select * from list_people()"), FORBIDDEN);
  await assert.rejects(as("guest", "select * from list_people()"), FORBIDDEN);

  const emails = async (search) =>
    (await as("ada", "select * from list_people($1)", [search])).map((p) => p.email);
  assert.deepEqual(await emails(""), [
    "sam@example.com",
    "ada@example.com",
    "vic@example.com",
    "uma@example.com",
  ]);
  assert.deepEqual(await emails("ada AD"), ["ada@example.com"]);
  assert.deepEqual(await emails(" Super "), ["sam@example.com"]);
  assert.deepEqual(await emails("%"), []);
});

test("the last super admin cannot be removed", async () => {
  await assert.rejects(setRole("sam", "sam", "user"), { code: "P0001" });
  await setRole("sam", "ada", "super_admin");
  await setRole("sam", "sam", "user");
  assert.equal(await hasRole("sam", "admin"), false);
  await assert.rejects(setRole("ada", "ada", "admin"), { code: "P0001" });
});

test("admins can add and remove volunteers, but not touch other admins", async () => {
  await setRole("ada", "uma", "volunteer");
  assert.equal(await hasRole("uma", "volunteer"), true);
  await setRole("ada", "uma", "user");
  assert.equal(await hasRole("uma", "volunteer"), false);

  for (const role of ["user", "volunteer"]) {
    await assert.rejects(setRole("ada", "sam", role), FORBIDDEN);
    await assert.rejects(setRole("ada", "ada", role), FORBIDDEN);
  }
  await assert.rejects(setRole("vic", "uma", "volunteer"), FORBIDDEN);
  await assert.rejects(setRole("vic", "vic", "admin"), FORBIDDEN);
});

test("applications are read and reviewed by admins only", async () => {
  const { rows } = await db.query(`
    insert into volunteer_requests (full_name, email, reason, availability)
    values ('Nia New', 'nia@example.com', 'To help', 'Weekends') returning id`);
  const review = (person, decision) =>
    as(person, "select review_volunteer_request($1, $2)", [rows[0].id, decision]);

  assert.equal((await as("vic", "select * from volunteer_requests")).length, 0);
  await assert.rejects(as("guest", "select * from volunteer_requests"), FORBIDDEN);
  assert.equal((await as("ada", "select * from volunteer_requests")).length, 1);
  await assert.rejects(as("ada", "update volunteer_requests set status = 'approved'"), FORBIDDEN);

  await assert.rejects(review("vic", "approved"), FORBIDDEN);
  await assert.rejects(review("guest", "approved"), FORBIDDEN);
  await assert.rejects(review("ada", "maybe"), { code: "P0001" });
  await review("ada", "approved");
  const [request] = await as("ada", "select status, reviewed_by from volunteer_requests");
  assert.deepEqual(request, { status: "approved", reviewed_by: ID.ada });
});

test("only the server can look an account up by email", async () => {
  await assert.rejects(as("sam", "select * from find_account('uma@example.com')"), FORBIDDEN);
  await assert.rejects(as("guest", "select * from find_account('uma@example.com')"), FORBIDDEN);

  const find = async (email) => (await db.query("select * from find_account($1)", [email])).rows;
  assert.deepEqual(await find(" VIC@example.com "), [{ id: ID.vic, role: "volunteer", confirmed: true }]);
  assert.deepEqual(await find("uma@example.com"), [{ id: ID.uma, role: "user", confirmed: false }]);
  assert.deepEqual(await find("nobody@example.com"), []);
});
