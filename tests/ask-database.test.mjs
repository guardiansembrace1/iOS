/** Runs the real migration on PGlite: Postgres with pgvector, in process. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";

const MIGRATIONS = [
  "20261211000000_ask_pools.sql",
  "20261222020000_ask_daily_limits.sql",
  "20261222030000_ask_questions_left.sql",
  "20261224000000_ask_questions_used.sql",
].map(
  (file) => new URL(`../supabase/migrations/${file}`, import.meta.url)
);

/** A unit vector at the given cosine similarity to [1, 0, 0, ...]. */
const at = (similarity) =>
  JSON.stringify([similarity, Math.sqrt(1 - similarity ** 2), ...Array(382).fill(0)]);

const USER = (n) => `00000000-0000-0000-0000-00000000000${n}`;
/** Day limit 3 and passage limit 2 keep the tests short. */
const consume = (user, passage) =>
  `consume_ask_questions('${user}', ${passage === null ? "null" : `'${passage}'`}, 3, 2, 'America/New_York')`;
const ask = async (user, passage) => (await db.query(`select * from ${consume(user, passage)}`)).rows[0];

let db;
let pools;

before(async () => {
  db = await PGlite.create({ extensions: { vector } });
  // Supabase provides these roles and lets them use the public schema.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  for (const migration of MIGRATIONS) await db.exec(await readFile(migration, "utf8"));
  await db.exec("grant usage on schema extensions to anon, authenticated, service_role");

  const { rows } = await db.query(`
    insert into pools (slug, name, is_active)
    values ('a', 'A', true), ('b', 'B', true), ('off', 'Off', false)
    returning id, slug`);
  pools = Object.fromEntries(rows.map(({ slug, id }) => [slug, id]));
  for (const [pool, ref, similarity] of [
    ["a", "near", 0.95],
    ["a", "middle", 0.85],
    ["a", "far", 0.2],
    ["b", "other", 0.9],
    ["off", "hidden", 0.99],
  ]) {
    await db.query("insert into chunks (pool_id, ref, text, embedding) values ($1, $2, '', $3)", [
      pools[pool],
      ref,
      at(similarity),
    ]);
  }
});

async function as(role, run) {
  await db.exec(`set role ${role}`);
  try {
    return await run();
  } finally {
    await db.exec("reset role");
  }
}

async function match(slugs, count = 10, minimum = 0.8) {
  const ids = slugs.map((slug) => pools[slug]);
  const { rows } = await db.query("select ref from match_chunks($1, $2::uuid[], $3, $4)", [
    at(1),
    ids,
    count,
    minimum,
  ]);
  return rows.map((row) => row.ref);
}

test("match_chunks searches only the chosen, active pools, best first", async () => {
  assert.deepEqual(await match(["a"]), ["near", "middle"]);
  assert.deepEqual(await match(["a", "b", "off"]), ["near", "other", "middle"]);
  assert.deepEqual(await match(["a"], 1), ["near"]);
});

test("match_chunks returns nothing when nothing is similar enough", async () => {
  assert.deepEqual(await match(["a", "b"], 10, 0.99), []);
});

test("anyone can read pools and chunks; only the service role can write", async () => {
  for (const role of ["anon", "authenticated"]) {
    await as(role, async () => {
      assert.equal((await db.query("select * from pools")).rows.length, 3);
      assert.deepEqual(await match(["a"]), ["near", "middle"]);
      const denied = /permission denied/;
      await assert.rejects(db.query("insert into pools (slug, name) values ('x', 'X')"), denied);
      await assert.rejects(db.query("update chunks set text = 'x'"), denied);
      await assert.rejects(db.query("delete from chunks"), denied);
      await assert.rejects(db.query("select * from ask_rate_limits"), denied);
      await assert.rejects(db.query(`select * from ${consume(USER(9), null)}`), denied);
    });
  }
  await as("service_role", () => db.query("update pools set description = 'x' where slug = 'a'"));
});

test("each person gets the day's questions, then is told when they come back", async () => {
  await as("service_role", async () => {
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await ask(USER(1), null));
    assert.deepEqual(results.map((r) => r.allowed), [true, true, true, false, false]);
    assert.deepEqual(results.map((r) => r.questions_left), [2, 1, 0, 0, 0]);
    assert.equal(results[4].limit_reached, "day");
    // Seconds until midnight in New York, so at most a day.
    assert.ok(results[4].retry_after_seconds >= 1 && results[4].retry_after_seconds <= 25 * 3600);
    assert.equal((await ask(USER(2), null)).allowed, true);
  });
});

test("one passage allows fewer questions, and a refused one costs nothing from the day", async () => {
  await as("service_role", async () => {
    const results = [];
    for (let i = 0; i < 3; i++) results.push(await ask(USER(3), "John 3:16"));
    assert.deepEqual(results.map((r) => [r.allowed, r.limit_reached]), [
      [true, null], [true, null], [false, "verse"],
    ]);
    // Same passage however it is typed.
    const refused = await ask(USER(3), " john 3:16");
    assert.equal(refused.limit_reached, "verse");
    assert.equal(refused.questions_left, 1);
    // Two used from the day of 3, so one is left for another passage.
    assert.equal((await ask(USER(3), "Psalm 23")).allowed, true);
    assert.equal((await ask(USER(3), "Psalm 24")).limit_reached, "day");
  });
});

test("the questions come back the next day", async () => {
  await as("service_role", async () => {
    for (let i = 0; i < 3; i++) await ask(USER(4), null);
    assert.equal((await ask(USER(4), null)).allowed, false);
    await db.query(
      "update ask_rate_limits set window_start = window_start - interval '1 day' where subject like $1",
      [`%${USER(4)}%`]
    );
    assert.equal((await ask(USER(4), null)).allowed, true);
  });
});

test("the app can read how many questions it has used today, and only its own", async () => {
  const used = async (user) => {
    await db.exec(`set request.jwt.claim.sub = '${user}'`);
    const { rows } = await db.query("select ask_questions_used_today() as used");
    return rows[0].used;
  };
  assert.equal(await used(USER(8)), 0);
  await ask(USER(8), null);
  await ask(USER(8), "Psalm 1");
  assert.equal(await used(USER(8)), 2);
  assert.equal(await used(USER(9)), 0, "someone else's count is not visible");
  await db.exec("reset request.jwt.claim.sub");
});
