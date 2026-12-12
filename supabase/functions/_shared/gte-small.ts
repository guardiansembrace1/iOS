/**
 * gte-small, the embedding model built into Supabase's Edge Runtime.
 *
 * Ingestion and questions both go through here: vectors are only comparable
 * when the same model produced them with the same options.
 */

interface EmbeddingSession {
  run(input: string, options: { mean_pool: boolean; normalize: boolean }): Promise<number[]>;
}

// Provided by the Edge Runtime; it has no published types.
declare const Supabase: {
  ai: { Session: new (model: "gte-small") => EmbeddingSession };
};

let session: EmbeddingSession | undefined;

export function embed(text: string): Promise<number[]> {
  session ??= new Supabase.ai.Session("gte-small");
  return session.run(text, { mean_pool: true, normalize: true });
}
