/** Deleting your own account, checked against the real migrations on PGlite. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = [
  "20261211010000_rbac.sql",
  "20261211020000_volunteers.sql",
  "20261211030000_opportunities.sql",
  "20261216000000_delete_own_account.sql",
].map((file) => new URL(`../supabase/migrations/${file}`, import.meta.url));
const id = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const ID = { sam: id(1), sue: id(2), vic: id(3) };

let db;

beforeEach(async () => {
  db = await PGlite.create();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email varchar(255), raw_user_meta_data jsonb, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
    -- Tables made in the dashboard, with the links the live project has.
    create table public.profiles (id uuid primary key references auth.users (id) on delete cascade);
    create table public.notes (user_id uuid references public.profiles (id) on delete cascade);
    create table public.news_posts (created_by uuid references public.profiles (id));
    create table public.volunteer_applications (
      user_id uuid references public.profiles (id) on delete cascade,
      reviewed_by uuid references public.profiles (id));
  `);
  for (const migration of MIGRATIONS) await db.exec(await readFile(migration, "utf8"));
  await db.exec(`
    insert into auth.users values ('${ID.sam}', 'sam@example.com'), ('${ID.sue}', 'sue@example.com'), ('${ID.vic}', 'Vic@example.com');
    insert into profiles select id from auth.users;
    insert into user_roles (user_id, role) values
      ('${ID.sam}', 'super_admin'), ('${ID.sue}', 'super_admin'), ('${ID.vic}', 'volunteer');
  `);
});

async function deleteAs(person) {
  await db.exec(`set test.uid = '${ID[person] ?? ""}'`);
  await db.exec(`set role ${person === "guest" ? "anon" : "authenticated"}`);
  try {
    await db.query("select delete_own_account()");
  } finally {
    await db.exec("reset role");
  }
}
const count = async (from) =>
  (await db.query(`select count(*)::int as n from ${from}`)).rows[0].n;

test("removes the person and what belongs to them, and nobody else", async () => {
  await db.exec(`
    insert into notes values ('${ID.vic}'), ('${ID.sam}');
    insert into news_posts values ('${ID.vic}');
    insert into volunteer_applications values ('${ID.sam}', '${ID.vic}');
    insert into volunteer_opportunities (id, title) values ('${id(9)}', 'Food drive');
    insert into shift_signups (opportunity_id, user_id) values ('${id(9)}', '${ID.vic}');
    insert into volunteer_requests (full_name, email, reason, availability)
    values ('Vic', 'vic@example.com', 'x', 'x'), ('Nia', 'nia@example.com', 'x', 'x');
  `);
  await deleteAs("vic");
  assert.equal(await count(`auth.users where id = '${ID.vic}'`), 0);
  assert.equal(await count("auth.users"), 2);
  assert.equal(await count("user_roles"), 2);
  assert.equal(await count("notes"), 1);
  assert.equal(await count("shift_signups"), 0);
  assert.equal(await count("volunteer_requests"), 1);
  assert.equal(await count("news_posts where created_by is null"), 1);
  assert.equal(await count("volunteer_applications where reviewed_by is null"), 1);
});

test("the last super admin cannot leave, and guests cannot call it", async () => {
  await deleteAs("sue");
  await assert.rejects(deleteAs("sam"), { code: "P0001" });
  await assert.rejects(deleteAs("guest"), { code: "42501" });
  assert.equal(await count("auth.users"), 2);
});
