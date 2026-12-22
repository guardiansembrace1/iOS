/**
 * Loads the King James Version into the Ask feature's `protestant-kjv` pool.
 *
 *   npm run ingest:kjv
 *
 * Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.ingest.
 *
 * Run by hand from a trusted machine; it never ships in the app. Needs the
 * migration applied and the `embed` function deployed, and Node 22.18 or later
 * (it imports lib/bible.ts directly).
 *
 * Safe to run again at any time. Passages already stored with the same text
 * are skipped, changed ones are replaced and leftovers are removed, so a run
 * that was interrupted picks up where it stopped.
 */
import { readFile } from "node:fs/promises";
import { BOOKS } from "../lib/bible.ts";
import { createAskStore } from "./ingest/ask-store.mjs";
import { chunkChapter } from "./ingest/kjv-chunks.mjs";

const POOL = {
  slug: "protestant-kjv",
  name: "King James Version",
  description: "The 66-book Protestant Bible in the King James Version (1769). Public domain.",
};

// Small, because embedding is CPU work and an Edge Function call has a CPU limit.
const BATCH = 4;
const PARALLEL = 3;

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} before running this script.`);
  return value;
}

async function readChunks() {
  const books = await Promise.all(
    BOOKS.map(async (book) => {
      const url = new URL(`../public/bible/${book.slug}.json`, import.meta.url);
      const { chapters } = JSON.parse(await readFile(url, "utf8"));
      return chapters.flatMap((verses, i) => chunkChapter(book, i + 1, verses));
    })
  );
  return books.flat();
}

async function main() {
  const store = createAskStore(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"));
  const chunks = await readChunks();

  const poolId = await store.savePool(POOL);
  const stored = await store.storedHashes(poolId);
  const pending = chunks.filter((c) => stored.get(c.ref) !== c.metadata.content_hash);
  console.log(`${chunks.length} passages, ${pending.length} to embed.`);

  const batches = [];
  for (let i = 0; i < pending.length; i += BATCH) batches.push(pending.slice(i, i + BATCH));

  let done = 0;
  async function worker() {
    for (let batch = batches.shift(); batch; batch = batches.shift()) {
      const embeddings = await store.embed(batch.map((c) => c.embeddingInput));
      await store.saveChunks(
        batch.map(({ ref, text, metadata }, i) => ({
          pool_id: poolId,
          ref,
          text,
          metadata,
          embedding: JSON.stringify(embeddings[i]),
        }))
      );
      done += batch.length;
      process.stdout.write(`\r${done} of ${pending.length} embedded`);
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  if (done > 0) process.stdout.write("\n");

  const current = new Set(chunks.map((c) => c.ref));
  const outdated = [...stored.keys()].filter((ref) => !current.has(ref));
  await store.deleteChunks(poolId, outdated);

  await store.activatePool(poolId);
  console.log(`Done. Removed ${outdated.length} outdated passages. The pool is active.`);
}

main().catch((error) => {
  console.error(`\n${error.message}`);
  process.exit(1);
});
