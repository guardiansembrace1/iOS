"use client";
import { useEffect, useRef, useState } from "react";
import { askQuestion, questionsLeftToday, type AskAnswer, type AskRequest } from "@/lib/ask";

export type AskTurn = {
  id: number;
  question: string;
  passageRef: string | null;
} & (
  | { status: "loading" }
  | { status: "answered"; result: AskAnswer }
  | { status: "failed"; message: string }
);

/**
 * The questions asked on this screen and their answers, oldest first. One
 * question runs at a time. Nothing is kept after the screen closes.
 */
export function useAskThread() {
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const [questionsLeft, setQuestionsLeft] = useState<number | null>(null);
  const nextId = useRef(1);
  const busy = turns.at(-1)?.status === "loading";

  // Start from the real count, not a fresh 15, each time Ask opens.
  useEffect(() => {
    let current = true;
    questionsLeftToday().then((left) => {
      // An answer that arrived first has the newer count; keep it.
      if (current && left !== null) setQuestionsLeft((now) => now ?? left);
    });
    return () => {
      current = false;
    };
  }, []);

  async function ask(request: AskRequest) {
    if (busy) return;
    const id = nextId.current++;
    const base = { id, question: request.question, passageRef: request.passageRef ?? null };
    const settle = (turn: AskTurn) => setTurns((all) => all.map((t) => (t.id === id ? turn : t)));

    setTurns((all) => [...all, { ...base, status: "loading" }]);
    try {
      const result = await askQuestion(request);
      if (result.questions_left_today !== null) setQuestionsLeft(result.questions_left_today);
      settle({ ...base, status: "answered", result });
    } catch (error) {
      settle({
        ...base,
        status: "failed",
        message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    }
  }

  return { turns, busy, questionsLeft, ask };
}
