/** The tables first made in the dashboard, after the hardening migration. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = [
  "20261211010000_rbac.sql",
  "20261211020000_volunteers.sql",
  "20261222000000_harden_dashboard_tables.sql",
  "20261222010000_sign_up_names.sql",
].map((file) => new URL(`../supabase/migrations/${file}`, import.meta.url));
const id = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const ID = { ada: id(1), mel: id(2), vic: id(3) };
const FORBIDDEN = { code: "42501" };
const CONTENT = ["mission_content", "giving_catalog_items", "news_posts", "events"];

let db;

beforeEach(async () => {
  db = await PGlite.create();
  // The live tables as they were, with the dashboard's grants and policies.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email varchar(255), raw_user_meta_data jsonb, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
    create type user_role as enum ('member', 'volunteer', 'staff', 'admin');
    create table public.profiles (id uuid primary key references auth.users (id) on delete cascade,
      email text, display_name text, role user_role not null default 'member',
      notification_opt_in boolean not null default true);
    create function public.handle_new_user() returns trigger language plpgsql security definer
      as $$ begin insert into public.profiles (id, email) values (new.id, new.email); return new; end; $$;
    create trigger on_auth_user_created after insert on auth.users
      for each row execute function public.handle_new_user();
    create table public.notes (id serial, user_id uuid not null references public.profiles (id), verse_ref text not null);
    create table public.plan_progress (user_id uuid not null references public.profiles (id), plan_id int);
    create table public.volunteer_applications (id serial, user_id uuid not null references public.profiles (id));
    create table public.mission_content (title text);
    create table public.giving_catalog_items (title text);
    create table public.news_posts (title text);
    create table public.events (title text);
    grant all on all tables in schema public to anon, authenticated;
    grant all on all sequences in schema public to anon, authenticated;
    do $$ declare t text; begin
      foreach t in array array['profiles','notes','plan_progress','volunteer_applications',
                               'mission_content','giving_catalog_items','news_posts','events']
      loop execute format('alter table public.%I enable row level security', t); end loop;
    end $$;
    create policy "users read own profile" on profiles for select using (auth.uid() = id);
    create policy "users update own profile" on profiles for update using (auth.uid() = id);
    create policy "users manage own notes" on notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
    create policy "users manage own plan progress" on plan_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
    create policy "users manage own volunteer application" on volunteer_applications for select using (auth.uid() = user_id);
    create policy "users submit volunteer application" on volunteer_applications for insert with check (auth.uid() = user_id);
    create policy "staff manage volunteer applications" on volunteer_applications for all
      using (exists (select 1 from profiles where id = auth.uid() and role in ('staff', 'admin')));
    create policy "mission content is public" on mission_content for select using (true);
    create policy "giving catalog is public" on giving_catalog_items for select using (true);
    create policy "news is public" on news_posts for select using (true);
    create policy "events are public" on events for select using (true);
    create policy "staff manage mission content" on mission_content for all
      using (exists (select 1 from profiles where id = auth.uid() and role in ('staff', 'admin')));
    create policy "staff manage giving catalog" on giving_catalog_items for all
      using (exists (select 1 from profiles where id = auth.uid() and role in ('staff', 'admin')));
    create policy "staff manage news" on news_posts for all
      using (exists (select 1 from profiles where id = auth.uid() and role in ('staff', 'admin')));
    create policy "staff manage events" on events for all
      using (exists (select 1 from profiles where id = auth.uid() and role in ('staff', 'admin')));
  `);
  for (const migration of MIGRATIONS) await db.exec(await readFile(migration, "utf8"));
  await db.exec(`
    insert into auth.users (id, email) values
      ('${ID.ada}', 'ada@example.com'), ('${ID.mel}', 'mel@example.com'), ('${ID.vic}', 'vic@example.com');
    insert into user_roles (user_id, role) values ('${ID.ada}', 'admin'), ('${ID.vic}', 'volunteer');
    -- Mel set this herself under the old rules.
    update profiles set role = 'admin' where id = '${ID.mel}';
    insert into news_posts values ('Welcome');
    insert into volunteer_applications (user_id) values ('${ID.mel}');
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

test("people can change their name, but never their role", async () => {
  await as("vic", "update profiles set display_name = 'Vic' where id = $1", [ID.vic]);
  await as("vic", "update profiles set display_name = 'Not mine' where id = $1", [ID.mel]);
  const names = await db.query("select id, display_name from profiles order by id");
  assert.deepEqual(names.rows.map((r) => r.display_name), [null, null, "Vic"]);

  await assert.rejects(as("vic", "update profiles set role = 'admin' where id = $1", [ID.vic]), FORBIDDEN);
  await assert.rejects(as("guest", "update profiles set display_name = 'x'"), FORBIDDEN);
  assert.deepEqual(await as("vic", "select id from profiles"), [{ id: ID.vic }]);
});

test("only real admins change content, and anyone can read it", async () => {
  for (const table of CONTENT) {
    for (const person of ["mel", "vic", "guest"]) {
      // A refused insert fails; refused updates and deletes just change nothing.
      await assert.rejects(as(person, `insert into ${table} values ('x')`), FORBIDDEN);
      await as(person, `update ${table} set title = 'changed'`).catch(() => {});
      await as(person, `delete from ${table}`).catch(() => {});
    }
    await as("ada", `insert into ${table} values ('By Ada')`);
    await as("ada", `update ${table} set title = title || '!'`);
  }
  assert.deepEqual(await as("guest", "select title from news_posts order by 1"), [
    { title: "By Ada!" },
    { title: "Welcome!" },
  ]);
  await as("ada", "delete from events");
  assert.deepEqual(await as("guest", "select * from events"), []);
});

test("old applications can be read, but not added to", async () => {
  assert.equal((await as("mel", "select * from volunteer_applications")).length, 1);
  assert.equal((await as("vic", "select * from volunteer_applications")).length, 0);
  assert.equal((await as("ada", "select * from volunteer_applications")).length, 1);
  await assert.rejects(
    as("vic", "insert into volunteer_applications (user_id) values ($1)", [ID.vic]),
    FORBIDDEN
  );
});

test("notes stay private, and new accounts still get a profile", async () => {
  await as("vic", "insert into notes (user_id, verse_ref) values ($1, 'John 3:16')", [ID.vic]);
  await assert.rejects(as("vic", "insert into notes (user_id, verse_ref) values ($1, 'x')", [ID.mel]), FORBIDDEN);
  assert.equal((await as("mel", "select * from notes")).length, 0);
  assert.equal((await as("vic", "select * from notes")).length, 1);

  await assert.rejects(as("vic", "select handle_new_user()"), FORBIDDEN);
  await db.exec(`insert into auth.users (id, email) values ('${id(9)}', 'new@example.com')`);
  assert.equal((await db.query(`select * from profiles where id = '${id(9)}'`)).rows.length, 1);
});

test("a new sign-up gets their name and the plain user role", async () => {
  const long = "x".repeat(100);
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${id(4)}', 'new@example.com', '{"display_name": "  Ruth  ", "role": "super_admin"}'),
      ('${id(5)}', 'blank@example.com', '{"display_name": "   "}'),
      ('${id(6)}', 'long@example.com', '{"display_name": "${long}"}');
  `);
  const names = await db.query(
    "select display_name from profiles where id = any($1) order by id",
    [[id(4), id(5), id(6)]],
  );
  assert.deepEqual(names.rows.map((r) => r.display_name), ["Ruth", null, "x".repeat(80)]);
  const roles = await db.query("select count(*)::int n from user_roles where user_id = any($1)", [[id(4), id(5), id(6)]]);
  assert.equal(roles.rows[0].n, 0);
});
