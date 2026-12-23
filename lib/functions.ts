import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "./supabase";

interface InvokeMessages {
  /** Shown when the server cannot be reached. */
  offline: string;
  /** Shown when it fails without saying why. */
  unavailable: string;
}

/**
 * Calls one of our Edge Functions. Rejects with an Error whose message can be
 * shown to the reader: the functions write their messages for that.
 */
export async function invokeFunction<T>(
  name: string,
  body: Record<string, unknown>,
  { offline, unavailable }: InvokeMessages
): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body, timeout: 120_000 });
  // The reader sees a plain message; the real cause goes to the console
  // (Safari > Develop > Simulator on a Mac) so a failure can be traced.
  if (error) console.error(`[${name}]`, error, (error as { context?: unknown }).context);
  if (error instanceof FunctionsFetchError) throw new Error(offline);
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const failure = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(failure?.error?.message ?? unavailable);
  }
  if (error || !data) throw new Error(unavailable);
  return data;
}
