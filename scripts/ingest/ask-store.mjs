/**
 * Everything the ingestion script asks of Supabase: the pool row, its stored
 * passages, and embeddings from the `embed` function.
 */
import { createClient } from "@supabase/supabase-js";

const PAGE = 1000;
const DELETE_BATCH = 100;
const EMBED_ATTEMPTS = 8;
const LONGEST_PAUSE = 15_000;
/** The status an Edge Function ends with when it runs out of CPU or memory. */
const OUT_OF_RESOURCES = 546;

function unwrap({ data, error }, action) {
  if (error) throw new Error(`Could not ${action}: ${error.message}`);
  return data;
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createAskStore(url, serviceKey) {
  const client = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  /** Retries, because a long run will meet the odd cold start or CPU limit. */
  async function embed(texts) {
    for (let attempt = 1; ; attempt++) {
      const { data, error } = await client.functions.invoke("embed", { body: { texts } });
      if (!error) return data.embeddings;

      const status = error.context?.status;
      const permanent = status === 400 || status === 401 || status === 404;
      if (permanent || attempt === EMBED_ATTEMPTS) {
        throw new Error(`The embed function failed (${status ?? "no response"}): ${error.message}`);
      }
      await pause(Math.min(1000 * 2 ** (attempt - 1), LONGEST_PAUSE));

      if (status === OUT_OF_RESOURCES && texts.length > 1) {
        const half = Math.ceil(texts.length / 2);
        return [...(await embed(texts.slice(0, half))), ...(await embed(texts.slice(half)))];
      }
    }
  }

  return {
    embed,

    /** Creates or updates the pool. is_active is left as it is. */
    async savePool(pool) {
      const result = await client
        .from("pools")
        .upsert(pool, { onConflict: "slug" })
        .select("id")
        .single();
      return unwrap(result, "save the pool").id;
    },

    async activatePool(poolId) {
      unwrap(
        await client.from("pools").update({ is_active: true }).eq("id", poolId),
        "activate the pool"
      );
    },

    /** Stored content hashes by ref, to tell what still needs work. */
    async storedHashes(poolId) {
      const hashes = new Map();
      for (let from = 0; ; from += PAGE) {
        const rows = unwrap(
          await client
            .from("chunks")
            .select("ref, content_hash:metadata->>content_hash")
            .eq("pool_id", poolId)
            .order("ref")
            .range(from, from + PAGE - 1),
          "read stored passages"
        );
        rows.forEach((row) => hashes.set(row.ref, row.content_hash));
        if (rows.length < PAGE) return hashes;
      }
    },

    async saveChunks(rows) {
      unwrap(await client.from("chunks").upsert(rows, { onConflict: "pool_id,ref" }), "save passages");
    },

    async deleteChunks(poolId, refs) {
      for (let i = 0; i < refs.length; i += DELETE_BATCH) {
        unwrap(
          await client
            .from("chunks")
            .delete()
            .eq("pool_id", poolId)
            .in("ref", refs.slice(i, i + DELETE_BATCH)),
          "remove outdated passages"
        );
      }
    },
  };
}
