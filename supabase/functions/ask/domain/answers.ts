import type { Answer } from "./types.ts";

export function notFoundAnswer(): Answer {
  return {
    answer:
      "I couldn't find anything in the selected texts that answers this, so I won't guess. " +
      "Try asking another way, or open the passage you have in mind and ask from there.",
    citations: [],
    refused: true,
    crisis: false,
  };
}

export function crisisAnswer(): Answer {
  return {
    answer:
      "I'm so sorry you're carrying this. You matter, and you don't have to face it alone. " +
      "Please call or text 988 now to reach the Suicide & Crisis Lifeline (US, free, 24/7). " +
      "If you are outside the US, or anyone is in immediate danger, " +
      "call your local emergency services.",
    citations: [],
    refused: true,
    crisis: true,
  };
}
