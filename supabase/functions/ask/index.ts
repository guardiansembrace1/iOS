/**
 * Ask: answers Bible questions only from the text pools the reader selected.
 *
 * This file just wires the parts together:
 *   domain/          rules and wording, no I/O
 *   application/     the use case, and the ports it needs
 *   infrastructure/  Supabase, Claude and OpenAI behind those ports
 *   http/            request parsing, status codes, CORS
 */
import { createClient } from "npm:@supabase/supabase-js@2.116.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2.116.0/cors";
import { embed } from "../_shared/gte-small.ts";
import { requireEnv, serviceKey } from "../_shared/keys.ts";
import { createAskQuestion } from "./application/ask-question.ts";
import { createHandler } from "./http/handler.ts";
import { createIdentify } from "./infrastructure/caller-identity.ts";
import { createClaudeWriter } from "./infrastructure/claude-writer.ts";
import { createOpenAIWriter } from "./infrastructure/openai-writer.ts";
import { createLibrary } from "./infrastructure/supabase-library.ts";
import { createRateLimiter } from "./infrastructure/supabase-rate-limiter.ts";

const key = serviceKey();
const supabase = createClient(requireEnv("SUPABASE_URL"), key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Claude when its key is set, otherwise OpenAI. Changing a secret restarts the
// function, so the choice follows the keys in Supabase.
const writer = Deno.env.get("ANTHROPIC_API_KEY")
  ? createClaudeWriter(() => requireEnv("ANTHROPIC_API_KEY"))
  : createOpenAIWriter(() => requireEnv("OPEN_AI_API_KEY"));

const ask = createAskQuestion({
  rateLimiter: createRateLimiter(supabase, key),
  library: createLibrary(supabase, embed),
  writer,
});

Deno.serve(createHandler({ ask, identify: createIdentify(supabase), corsHeaders }));
