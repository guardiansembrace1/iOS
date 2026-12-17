/**
 * Embeds text for the ingestion script. Not used by the app.
 *
 * gte-small only runs inside the Edge Runtime, so scripts/ingest-kjv.mjs sends
 * its text here. Requires the service-role key.
 */
import { embed } from "../_shared/gte-small.ts";
import { requireEnv } from "../_shared/keys.ts";

const MAX_TEXTS = 20;

/**
 * Asks the database, by reading a table only the service role may read.
 * Comparing with the function's own key is not enough: a project can have
 * several valid service keys, and the function is not given all of them.
 */
async function isServiceRole(request: Request): Promise<boolean> {
  const key =
    request.headers.get("apikey") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!key) return false;

  const url = `${requireEnv("SUPABASE_URL")}/rest/v1/ask_rate_limits?select=hits&limit=0`;
  const response = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  await response.body?.cancel();
  return response.ok;
}

function isTextList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_TEXTS &&
    value.every((item) => typeof item === "string" && item.length > 0)
  );
}

Deno.serve(async (request) => {
  if (!(await isServiceRole(request))) {
    return Response.json({ error: "The service-role key is required." }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const texts = (body as { texts?: unknown } | null)?.texts;
  if (!isTextList(texts)) {
    return Response.json({ error: `Send { texts: string[] }, 1 to ${MAX_TEXTS}.` }, { status: 400 });
  }

  const embeddings: number[][] = [];
  for (const text of texts) embeddings.push(await embed(text));
  return Response.json({ embeddings });
});
