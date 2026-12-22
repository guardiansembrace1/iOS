import type { AskQuestion } from "../application/ask-question.ts";
import type { Caller } from "../application/ports.ts";
import { AskError, type AskErrorCode } from "../domain/errors.ts";
import type { Question } from "../domain/types.ts";

const STATUS: Record<AskErrorCode, number> = {
  invalid_request: 400,
  sign_in_required: 401,
  question_too_long: 400,
  unknown_pool: 400,
  rate_limited: 429,
  unavailable: 503,
};

const MAX_BODY_LENGTH = 20_000;
const MAX_POOLS = 10;
// Letters, digits and reference punctuation only, because it goes in the prompt.
const PASSAGE_REF = /^[\p{L}\d][\p{L}\d .:'\u2013-]{0,59}$/u;

export interface HandlerDependencies {
  ask: AskQuestion;
  identify: (request: Request) => Promise<Caller>;
  corsHeaders: Record<string, string>;
}

export function createHandler({ ask, identify, corsHeaders }: HandlerDependencies) {
  const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
    Response.json(body, { status, headers: { ...corsHeaders, ...headers } });

  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

    try {
      if (request.method !== "POST") throw new AskError("invalid_request", "Use POST.");
      const question = parseQuestion(await request.text());
      const { answer, citations, refused, crisis, questionsLeft } = await ask(
        question,
        await identify(request)
      );
      return reply({
        answer,
        citations: citations.map(({ ref, pool, poolName }) => ({ ref, pool, pool_name: poolName })),
        refused,
        crisis,
        questions_left_today: questionsLeft ?? null,
      });
    } catch (error) {
      const failure = toAskError(error);
      const retryAfter = failure.retryAfterSeconds;
      return reply(
        { error: { code: failure.code, message: failure.message } },
        STATUS[failure.code],
        retryAfter ? { "Retry-After": String(retryAfter) } : {}
      );
    }
  };
}

function toAskError(error: unknown): AskError {
  if (error instanceof AskError) return error;
  // Logged for us, hidden from the reader. Adapters never put the question in
  // an error message, so it does not reach the logs.
  console.error("ask failed:", error);
  return new AskError("unavailable", "Ask is not available right now. Please try again shortly.");
}

function parseQuestion(raw: string): Question {
  if (raw.length > MAX_BODY_LENGTH) throw new AskError("invalid_request", "That request is too large.");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new AskError("invalid_request", "The request body must be JSON.");
  }

  const { question, passage_ref, pool_slugs } = (body ?? {}) as Record<string, unknown>;

  if (typeof question !== "string" || !question.trim()) {
    throw new AskError("invalid_request", "Please type a question.");
  }
  if (passage_ref != null && (typeof passage_ref !== "string" || !PASSAGE_REF.test(passage_ref))) {
    throw new AskError("invalid_request", "passage_ref must look like “John 3:16”.");
  }
  if (
    !Array.isArray(pool_slugs) ||
    pool_slugs.length === 0 ||
    pool_slugs.length > MAX_POOLS ||
    !pool_slugs.every((slug) => typeof slug === "string")
  ) {
    throw new AskError("invalid_request", "Choose at least one text to search.");
  }

  return { question: question.trim(), passageRef: passage_ref ?? null, poolSlugs: pool_slugs };
}
