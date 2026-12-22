import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import type { AnswerWriter, Draft } from "../application/ports.ts";
import { buildPrompt, SYSTEM_PROMPT } from "./prompt.ts";

const MODEL = "claude-opus-5-5";

const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["answered", "not_in_passages", "crisis"] },
    answer: { type: "string" },
  },
  required: ["status", "answer"],
  additionalProperties: false,
};

function parseDraft(json: string): Draft {
  const { status, answer } = JSON.parse(json) as { status?: unknown; answer?: unknown };
  if (status === "crisis" || status === "not_in_passages") return { status };
  if (status === "answered" && typeof answer === "string") return { status, text: answer };
  throw new Error("Claude returned an unexpected draft");
}

/**
 * Takes a way to get the key, not the key, so that a missing one fails here
 * and not at start-up, where it would take the crisis message down too.
 */
export function createClaudeWriter(getApiKey: () => string): AnswerWriter {
  return {
    async write({ question, passageRef, passages }) {
      const client = new Anthropic({ apiKey: getApiKey(), timeout: 50_000, maxRetries: 1 });
      const message = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16_000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildPrompt(question, passageRef, passages) }],
        output_config: {
          // Short answers from supplied text: low effort keeps the wait short.
          effort: "low",
          format: { type: "json_schema", schema: DRAFT_SCHEMA },
        },
        // If a safety classifier declines, retry on Anthropic's default fallback.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });

      if (message.stop_reason === "refusal") return { status: "not_in_passages" };
      if (message.stop_reason !== "end_turn") {
        throw new Error(`Claude stopped early: ${message.stop_reason}`);
      }
      return parseDraft(
        message.content.map((block) => (block.type === "text" ? block.text : "")).join("")
      );
    },
  };
}
