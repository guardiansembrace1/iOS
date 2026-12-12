"use client";
import { useState } from "react";
import { askQuestion, type AskAnswer, type AskRequest } from "@/lib/ask";

export type AskState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "answered"; result: AskAnswer }
  | { status: "failed"; message: string };

/** Runs one question at a time and holds its outcome. */
export function useAsk() {
  const [state, setState] = useState<AskState>({ status: "idle" });

  async function ask(request: AskRequest) {
    if (state.status === "loading") return;
    setState({ status: "loading" });
    try {
      setState({ status: "answered", result: await askQuestion(request) });
    } catch (error) {
      setState({
        status: "failed",
        message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    }
  }

  return { state, ask };
}
