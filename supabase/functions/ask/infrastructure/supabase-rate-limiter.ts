import type { SupabaseClient } from "npm:@supabase/supabase-js@2.116.0";
import { DAILY_QUESTIONS, QUESTIONS_PER_PASSAGE } from "../domain/limits.ts";
import type { RateLimiter } from "../application/ports.ts";

/** The day's questions come back at midnight here. */
const TIME_ZONE = "America/New_York";

export function createRateLimiter(client: SupabaseClient): RateLimiter {
  return {
    async consume(userId, passageRef) {
      const { data, error } = await client
        .rpc("consume_ask_questions", {
          p_user: userId,
          p_passage: passageRef,
          p_day_limit: DAILY_QUESTIONS,
          p_verse_limit: QUESTIONS_PER_PASSAGE,
          p_time_zone: TIME_ZONE,
        })
        .single<{
          allowed: boolean;
          limit_reached: "day" | "verse" | null;
          retry_after_seconds: number;
          questions_left: number;
        }>();
      if (error) throw new Error(`consume_ask_questions: ${error.message}`);
      if (data.allowed) return { allowed: true, questionsLeft: data.questions_left };
      return {
        allowed: false,
        limit: data.limit_reached === "verse" ? "passage" : "day",
        retryAfterSeconds: data.retry_after_seconds,
      };
    },
  };
}
