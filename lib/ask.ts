import { invokeFunction } from "./functions";
import { supabase } from "./supabase";

/**
 * Client side of the Ask feature. The work happens in the `ask` Edge Function
 * (supabase/functions/ask), which is also where the AI provider's key lives.
 */

/**
 * On unless a build sets NEXT_PUBLIC_ASK_ENABLED=false, for example to pause
 * Ask. While off, the screens say "Coming soon" and no question leaves the device.
 */
export const ASK_ENABLED = process.env.NEXT_PUBLIC_ASK_ENABLED !== "false";

/** Matches the limit the function enforces. */
export const MAX_QUESTION_LENGTH = 500;

/** Searched until there is a pool picker. */
export const DEFAULT_POOL_SLUGS = ["protestant-kjv"];

export interface Citation {
  ref: string;
  pool: string;
  pool_name: string;
}

export interface AskAnswer {
  answer: string;
  citations: Citation[];
  /** True when the selected texts did not answer the question. */
  refused: boolean;
  /** True when `answer` points to crisis support instead. */
  crisis: boolean;
  /** Questions left today, or null when this one was not counted. */
  questions_left_today: number | null;
}

/** Matches the limits the function enforces. */
export const DAILY_QUESTIONS = 15;
export const QUESTIONS_PER_PASSAGE = 3;

/**
 * How many of today's questions the signed-in reader has left, read from the
 * server so the count is right as soon as Ask opens. Null when it can't be read
 * (signed out or offline); the server still enforces the limit either way.
 */
export async function questionsLeftToday(): Promise<number | null> {
  const { data, error } = await supabase.rpc("ask_questions_used_today");
  if (error || typeof data !== "number") return null;
  return Math.max(DAILY_QUESTIONS - data, 0);
}

export interface AskRequest {
  question: string;
  passageRef?: string;
  poolSlugs?: string[];
}

/** Rejects with an Error whose message can be shown to the reader. */
export function askQuestion({
  question,
  passageRef,
  poolSlugs = DEFAULT_POOL_SLUGS,
}: AskRequest): Promise<AskAnswer> {
  return invokeFunction<AskAnswer>(
    "ask",
    { question, passage_ref: passageRef, pool_slugs: poolSlugs },
    {
      offline:
        "Could not reach the server. Ask needs a connection, but you can keep reading without one.",
      unavailable: "Ask is not available right now. Please try again shortly.",
    }
  );
}
