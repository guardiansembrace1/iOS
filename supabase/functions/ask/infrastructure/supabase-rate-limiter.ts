import type { SupabaseClient } from "npm:@supabase/supabase-js@2.116.0";
import type { Caller, RateLimiter } from "../application/ports.ts";

const WINDOW_SECONDS = 60 * 60;
const USER_LIMIT = 30;
// Higher than for one user, because a whole church can share one address.
const IP_LIMIT = 60;

/** An IPv6 household controls a whole /64, so that is what gets counted. */
function ipGroup(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.split("::");
  const left = head.split(":").filter(Boolean);
  const right = tail.split(":").filter(Boolean);
  const zeros = Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
  return [...left, ...zeros, ...right].slice(0, 4).join(":");
}

/** Keyed, so stored values cannot be turned back into addresses by guessing. */
async function keyedHash(value: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const algorithm = { name: "HMAC", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), algorithm, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createRateLimiter(client: SupabaseClient, hashSecret: string): RateLimiter {
  async function subjectFor({ userId, ip }: Caller): Promise<string> {
    if (userId) return `user:${userId}`;
    return `ip:${ip ? await keyedHash(ipGroup(ip), hashSecret) : "unknown"}`;
  }

  return {
    async consume(caller) {
      const { data, error } = await client
        .rpc("consume_ask_quota", {
          p_subject: await subjectFor(caller),
          p_limit: caller.userId ? USER_LIMIT : IP_LIMIT,
          p_window_seconds: WINDOW_SECONDS,
        })
        .single<{ allowed: boolean; retry_after_seconds: number }>();
      if (error) throw new Error(`consume_ask_quota: ${error.message}`);
      return { allowed: data.allowed, retryAfterSeconds: data.retry_after_seconds };
    },
  };
}
