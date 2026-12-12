import type { SupabaseClient } from "npm:@supabase/supabase-js@2.116.0";
import type { Caller } from "../application/ports.ts";

/**
 * Cloudflare sets cf-connecting-ip itself, whereas a caller can send any
 * x-forwarded-for it likes. The latter is only there for local runs.
 */
function ipOf(request: Request): string | null {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    null
  );
}

/** The signed-in user if the token is a real session, and the IP either way. */
export function createIdentify(client: SupabaseClient) {
  return async (request: Request): Promise<Caller> => {
    const ip = ipOf(request);
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    // Signed-out clients send the public API key as their token.
    if (!token || token === request.headers.get("apikey")) return { userId: null, ip };

    const { data } = await client.auth.getUser(token);
    return { userId: data.user?.id ?? null, ip };
  };
}
