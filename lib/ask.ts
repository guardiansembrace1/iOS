import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "./supabase";

/**
 * Client side of the Ask feature. The work happens in the `ask` Edge Function
 * (supabase/functions/ask), which is also where the AI provider's key lives.
 */

/**
 * Off until the Edge Function is deployed with an AI provider behind it. While
 * off, the screens say "Coming soon" and no question leaves the device.
 */
export const ASK_ENABLED = process.env.NEXT_PUBLIC_ASK_ENABLED === "true";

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
}

export interface AskRequest {
  question: string;
  passageRef?: string;
  poolSlugs?: string[];
}

/** Rejects with an Error whose message can be shown to the reader. */
export async function askQuestion({
  question,
  passageRef,
  poolSlugs = DEFAULT_POOL_SLUGS,
}: AskRequest): Promise<AskAnswer> {
  const { data, error } = await supabase.functions.invoke<AskAnswer>("ask", {
    body: { question, passage_ref: passageRef, pool_slugs: poolSlugs },
    timeout: 120_000,
  });
  if (error) throw new Error(await friendlyAskError(error));
  if (!data) throw new Error(UNAVAILABLE);
  return data;
}

const UNAVAILABLE = "Ask is not available right now. Please try again shortly.";

async function friendlyAskError(error: unknown): Promise<string> {
  if (error instanceof FunctionsFetchError) {
    return "Could not reach the server. Ask needs a connection, but you can keep reading without one.";
  }
  if (error instanceof FunctionsHttpError) {
    // The function writes its error messages for the reader.
    const response = error.context as Response;
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    return body?.error?.message ?? UNAVAILABLE;
  }
  return UNAVAILABLE;
}
