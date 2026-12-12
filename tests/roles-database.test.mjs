/** Who can do what, checked against the real roles migration on PGlite. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const MIGRATION = new URL("../supabase/migrations/20261211010000_rbac.sql", import.meta.url);
const ID = {
  sam: "00000000-0000-0000-0000-000000000001",
  ada: "00000000-0000-0000-0000-000000000002",
  uma: "00000000-0000-0000-0000-000000000003",
};
const FORBIDDEN = { code: "42501" };

let db;

beforeEach(async () => {
  db = await PGlite.create();
  // The parts of Supabase the migration relies on.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email varchar(255), raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
  `);
  await db.exec(await readFile(MIGRATION, "utf8"));
  await db.exec(`
    insert into auth.users values
      ('${ID.sam}', 'sam@example.com', '{"full_name": "Sam Super"}'),
      ('${ID.ada}', 'ada@example.com', '{"full_name": "Ada Admin"}'),
      ('${ID.uma}', 'uma@example.com', null);
    insert into public.user_roles (user_id, role)
    values ('${ID.sam}', 'super_admin'), ('${ID.ada}', 'admin');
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
    [await hasRole(person, "user"), await hasRole(person, "admin"), await hasRole(person, "super_admin")];
  assert.deepEqual(await held("uma"), [true, false, false]);
  assert.deepEqual(await held("ada"), [true, true, false]);
  assert.deepEqual(await held("sam"), [true, true, true]);
});

test("only super admins can change roles", async () => {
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
  assert.deepEqual(await emails(""), ["sam@example.com", "ada@example.com", "uma@example.com"]);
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
