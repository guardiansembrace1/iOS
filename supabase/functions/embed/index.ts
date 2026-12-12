/**
 * Embeds text for the ingestion script. Not used by the app.
 *
 * gte-small only runs inside the Edge Runtime, so scripts/ingest-kjv.mjs sends
 * its text here. Requires the service-role key.
 */
import { embed } from "../_shared/gte-small.ts";
import { serviceKeys } from "../_shared/keys.ts";

const MAX_TEXTS = 20;

async function sameSecret(a: string, b: string): Promise<boolean> {
  // Comparing digests keeps the timing independent of where the keys differ.
  const digest = async (value: string) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  const [left, right] = await Promise.all([digest(a), digest(b)]);
  return left.reduce((diff, byte, i) => diff | (byte ^ right[i]), 0) === 0;
}

async function isServiceRole(request: Request): Promise<boolean> {
  const presented =
    request.headers.get("apikey") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!presented) return false;
  const matches = await Promise.all(serviceKeys().map((key) => sameSecret(presented, key)));
  return matches.includes(true);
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
