/** Posting and taking opportunities, checked against the real migrations on PGlite. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = [
  "20261211010000_rbac.sql",
  "20261211020000_volunteers.sql",
  "20261211030000_opportunities.sql",
].map((file) => new URL(`../supabase/migrations/${file}`, import.meta.url));
const id = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const ID = { ada: id(1), vic: id(2), val: id(3), uma: id(4) };
const FORBIDDEN = { code: "42501" };
const REFUSED = { code: "P0001" };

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
    -- Tables that already exist, at their worst: no cascade, and policies that
    -- let anyone in.
    create table public.volunteer_opportunities (
      id uuid primary key default gen_random_uuid(), title text not null, description text,
      location text, starts_at timestamptz, ends_at timestamptz, slots_available integer);
    create table public.shift_signups (
      id uuid primary key default gen_random_uuid(),
      opportunity_id uuid references public.volunteer_opportunities (id), user_id uuid);
    grant all on public.volunteer_opportunities, public.shift_signups to anon, authenticated;
    create policy "Old" on public.volunteer_opportunities using (true) with check (true);
    create policy "Old ""too""" on public.shift_signups using (true) with check (true);
  `);
  for (const migration of MIGRATIONS) await db.exec(await readFile(migration, "utf8"));
  await db.exec(`
    insert into auth.users values
      ('${ID.ada}', 'ada@example.com', '{"full_name": "Ada Admin"}', now()),
      ('${ID.vic}', 'vic@example.com', '{"full_name": "Vic Volunteer"}', now()),
      ('${ID.val}', 'val@example.com', null, now()),
      ('${ID.uma}', 'uma@example.com', null, now());
    insert into public.user_roles (user_id, role)
    values ('${ID.ada}', 'admin'), ('${ID.vic}', 'volunteer'), ('${ID.val}', 'volunteer');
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

async function post(by, { starts = "1 day", ends = null, slots = null } = {}) {
  const [row] = await as(
    by,
    `insert into volunteer_opportunities (title, starts_at, ends_at, slots_available)
     values ('Food drive', now() + $1::interval, now() + $2::interval, $3) returning id`,
    [starts, ends, slots]
  );
  return row.id;
}
const list = (person) => as(person, "select * from list_opportunities()");
const take = (person, target) => as(person, "select take_opportunity($1)", [target]);
const leave = (person, target) => as(person, "select leave_opportunity($1)", [target]);

test("admins post and edit, and nobody else can", async () => {
  for (const person of ["guest", "uma", "vic"]) await assert.rejects(post(person), FORBIDDEN);
  const target = await post("ada");

  const rename = (person) =>
    as(person, "update volunteer_opportunities set title = 'New' where id = $1 returning id", [target]);
  assert.deepEqual(await rename("vic"), []);
  assert.equal((await rename("ada")).length, 1);
  assert.equal((await list("vic"))[0].title, "New");
});

test("only volunteers and above see and take opportunities", async () => {
  const target = await post("ada");
  for (const person of ["guest", "uma"]) {
    await assert.rejects(list(person), FORBIDDEN);
    await assert.rejects(take(person, target), FORBIDDEN);
  }
  const seen = async (person) => {
    const [{ taken, mine }] = await list(person);
    return { taken, mine };
  };
  await take("vic", target);
  await take("vic", target);
  assert.deepEqual(await seen("vic"), { taken: 1, mine: true });
  assert.deepEqual(await seen("val"), { taken: 1, mine: false });
  await leave("val", target);
  assert.deepEqual(await seen("vic"), { taken: 1, mine: true });
  await leave("vic", target);
  assert.deepEqual(await seen("vic"), { taken: 0, mine: false });
});

test("places run out, and open again when someone cancels", async () => {
  const target = await post("ada", { slots: 1 });
  await take("vic", target);
  await assert.rejects(take("val", target), REFUSED);
  await leave("vic", target);
  await take("val", target);
});

test("sign-ups cannot be read or written directly", async () => {
  const target = await post("ada");
  for (const person of ["guest", "vic", "ada"]) {
    await assert.rejects(as(person, "select * from shift_signups"), FORBIDDEN);
    await assert.rejects(
      as(person, "insert into shift_signups (opportunity_id, user_id) values ($1, $2)", [target, ID.vic]),
      FORBIDDEN
    );
  }
});

test("past opportunities cannot be taken, and leave the list after a day", async () => {
  const over = await post("ada", { starts: "-3 hours", ends: "-1 hour" });
  const running = await post("ada", { starts: "-1 hour", ends: "1 hour" });
  await post("ada", { starts: "-3 days" });
  assert.deepEqual((await list("vic")).map((o) => o.id), [over, running]);
  await assert.rejects(take("vic", over), REFUSED);
  await take("vic", running);
  await assert.rejects(take("vic", id(9)), REFUSED);
});

test("only admins see who signed up, and delete", async () => {
  const target = await post("ada");
  await take("vic", target);
  const signups = (person) => as(person, "select * from list_signups($1)", [target]);
  const remove = (person) => as(person, "select delete_opportunity($1)", [target]);
  for (const person of ["guest", "uma", "vic"]) {
    await assert.rejects(signups(person), FORBIDDEN);
    await assert.rejects(remove(person), FORBIDDEN);
  }
  assert.deepEqual(await signups("ada"), [
    { id: ID.vic, full_name: "Vic Volunteer", email: "vic@example.com" },
  ]);
  await remove("ada");
  assert.deepEqual(await list("ada"), []);
});
