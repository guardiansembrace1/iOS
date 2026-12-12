/** Runs the real migration on PGlite: Postgres with pgvector, in process. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";

const MIGRATION = new URL("../supabase/migrations/20261211000000_ask_pools.sql", import.meta.url);

/** A unit vector at the given cosine similarity to [1, 0, 0, ...]. */
const at = (similarity) =>
  JSON.stringify([similarity, Math.sqrt(1 - similarity ** 2), ...Array(382).fill(0)]);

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
  `);
  await db.exec(await readFile(MIGRATION, "utf8"));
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
      await assert.rejects(db.query("select * from consume_ask_quota('x', 1, 60)"), denied);
    });
  }
  await as("service_role", () => db.query("update pools set description = 'x' where slug = 'a'"));
});

test("the quota allows up to the limit, per caller, then says when to retry", async () => {
  const consume = async (subject) =>
    (await db.query("select * from consume_ask_quota($1, 3, 3600)", [subject])).rows[0];

  await as("service_role", async () => {
    // Should an hour end partway through, the count restarts: run it again.
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await consume("user:1"));
    assert.deepEqual(results.map((r) => r.allowed), [true, true, true, false, false]);
    const { retry_after_seconds: retry } = results[4];
    assert.ok(retry >= 1 && retry <= 3600);
    assert.equal((await consume("user:2")).allowed, true);
  });
});

test("the quota resets in the next window", async () => {
  await as("service_role", async () => {
    const consume = async () =>
      (await db.query("select * from consume_ask_quota('user:3', 1, 3600)")).rows[0].allowed;
    assert.equal(await consume(), true);
    assert.equal(await consume(), false);
    await db.query(
      "update ask_rate_limits set window_start = window_start - interval '1 hour' where subject = 'user:3'"
    );
    assert.equal(await consume(), true);
  });
});
