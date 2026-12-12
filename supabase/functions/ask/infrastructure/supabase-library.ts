import type { SupabaseClient } from "npm:@supabase/supabase-js@2.116.0";
import type { PassageLibrary } from "../application/ports.ts";
import type { Passage, Pool } from "../domain/types.ts";

const MATCH_COUNT = 12;
const MIN_SIMILARITY = 0.8;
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
