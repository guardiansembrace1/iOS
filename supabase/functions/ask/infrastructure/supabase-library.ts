import type { SupabaseClient } from "npm:@supabase/supabase-js@2.116.0";
import type { PassageLibrary } from "../application/ports.ts";
import type { Passage, Pool } from "../domain/types.ts";

// Well-known passages often rank outside the first ten (the Ten Commandments
// come 11th for "What are the ten commandments?"), so take a generous number.
const MATCH_COUNT = 24;
// gte-small scores everything high. Measured on the whole KJV: Bible and
// personal questions score 0.79 to 0.89 and off-topic ones 0.73 to 0.85. The
// ranges overlap, so this stops only the clearly unrelated and the model, told
// to answer from the passages alone, stops the rest.
const MIN_SIMILARITY = 0.78;
// Three of the longest chapters: Psalm 119 is 44 passages.
const MAX_CHAPTER_PASSAGES = 150;

interface ChunkRow {
  pool_id: string;
  ref: string;
  text: string;
}

function toPassages(rows: ChunkRow[], pools: Pool[]): Passage[] {
  const byId = new Map(pools.map((pool) => [pool.id, pool]));
  return rows.flatMap(({ pool_id, ref, text }) => {
    const pool = byId.get(pool_id);
    return pool ? [{ ref, text, pool }] : [];
  });
}

export function createLibrary(
  client: SupabaseClient,
  embed: (text: string) => Promise<number[]>
): PassageLibrary {
  return {
    async findPools(slugs) {
      const { data, error } = await client
        .from("pools")
        .select("id, slug, name")
        .in("slug", slugs)
        .eq("is_active", true)
        .returns<Pool[]>();
      if (error) throw new Error(`pools: ${error.message}`);
      return data;
    },

    async search(question, pools) {
      const { data, error } = await client
        .rpc("match_chunks", {
          query_embedding: JSON.stringify(await embed(question)),
          pool_ids: pools.map((pool) => pool.id),
          match_count: MATCH_COUNT,
          min_similarity: MIN_SIMILARITY,
        })
        .returns<ChunkRow[]>();
      if (error) throw new Error(`match_chunks: ${error.message}`);
      return toPassages(data as ChunkRow[], pools);
    },

    async chapters(chapterRefs, pools) {
      if (chapterRefs.length === 0) return [];
      const { data, error } = await client
        .from("chunks")
        .select("pool_id, ref, text")
        .in("pool_id", pools.map((pool) => pool.id))
        .in("metadata->>chapter_ref", chapterRefs)
        .order("metadata->>chapter_ref")
        .order("metadata->verse_start")
        .limit(MAX_CHAPTER_PASSAGES)
        .returns<ChunkRow[]>();
      if (error) throw new Error(`chunks: ${error.message}`);
      return toPassages(data, pools);
    },
  };
}
