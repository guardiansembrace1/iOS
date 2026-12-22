import type { AnswerWriter, Draft } from "../application/ports.ts";
import { buildPrompt, SYSTEM_PROMPT } from "./prompt.ts";

const ENDPOINT = "https://api.openai.com/v1/responses";
const MODEL = "gpt-6-luna";
const ATTEMPTS = 2;

const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["answered", "not_in_passages", "crisis"] },
    answer: { type: "string" },
  },
  required: ["status", "answer"],
  additionalProperties: false,
};

/** The parts of OpenAI's reply that are used here. */
interface ModelResponse {
  status: string;
  incomplete_details?: { reason?: string } | null;
  output: { type: string; content?: { type: string; text?: string }[] }[];
}

function parseDraft(json: string): Draft {
  const { status, answer } = JSON.parse(json) as { status?: unknown; answer?: unknown };
  if (status === "crisis" || status === "not_in_passages") return { status };
  if (status === "answered" && typeof answer === "string") return { status, text: answer };
  throw new Error("OpenAI returned an unexpected draft");
}

/** Sends the request, trying once more if OpenAI is busy. */
async function send(apiKey: string, body: unknown): Promise<ModelResponse> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(50_000),
    });
    if (response.ok) return (await response.json()) as ModelResponse;

    const busy = response.status === 429 || response.status >= 500;
    if (!busy || attempt === ATTEMPTS) {
      // The code only: OpenAI's message can repeat part of the key.
      const failure = (await response.json().catch(() => null)) as {
        error?: { code?: string };
      } | null;
      throw new Error(`OpenAI replied ${response.status} ${failure?.error?.code ?? ""}`.trim());
    }
    await response.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
}

/**
 * Takes a way to get the key, not the key, so that a missing one fails here
 * and not at start-up, where it would take the crisis message down too.
 */
export function createOpenAIWriter(getApiKey: () => string): AnswerWriter {
  return {
    async write({ question, passageRef, passages }) {
      const { status, incomplete_details, output } = await send(getApiKey(), {
        model: MODEL,
        instructions: SYSTEM_PROMPT,
        input: buildPrompt(question, passageRef, passages),
        // Short answers from supplied text: low effort keeps the wait short.
        reasoning: { effort: "low" },
        max_output_tokens: 8_000,
        text: {
          format: { type: "json_schema", name: "draft", schema: DRAFT_SCHEMA, strict: true },
        },
        // Do not keep readers' questions as stored responses.
        store: false,
      });

      const parts = output.flatMap((item) => (item.type === "message" ? (item.content ?? []) : []));
      const declined =
        incomplete_details?.reason === "content_filter" ||
        parts.some((part) => part.type === "refusal");
      if (declined) return { status: "not_in_passages" };
      if (status !== "completed") {
        throw new Error(`OpenAI stopped early: ${incomplete_details?.reason ?? status}`);
      }
      return parseDraft(
        parts.map((part) => (part.type === "output_text" ? part.text : "")).join("")
      );
    },
  };
}
