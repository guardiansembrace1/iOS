import type { SupabaseClient } from "npm:@supabase/supabase-js@2.116.0";
import { hashIp } from "../../_shared/caller-ip.ts";
import type { Caller, RateLimiter } from "../application/ports.ts";

const WINDOW_SECONDS = 60 * 60;
const USER_LIMIT = 30;
// Higher than for one user, because a whole church can share one address.
const IP_LIMIT = 60;

export function createRateLimiter(client: SupabaseClient, hashSecret: string): RateLimiter {
  async function subjectFor({ userId, ip }: Caller): Promise<string> {
    return userId ? `user:${userId}` : `ip:${await hashIp(ip, hashSecret)}`;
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
