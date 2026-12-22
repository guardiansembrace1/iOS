"use client";
import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import FormBanner from "@/components/auth/FormBanner";
import AskAnswerCard from "@/components/ask/AskAnswerCard";
import { useAsk } from "@/components/ask/useAsk";
import { ASK_ENABLED, MAX_QUESTION_LENGTH } from "@/lib/ask";

interface AskPanelProps {
  /** The passage the question is about, or null for the whole Bible. */
  passageRef?: string | null;
  onClearPassage?: () => void;
  onOpenReference: (ref: string) => void;
  /** Questions to offer as a starting point. */
  suggestions?: string[];
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";

/** The question form, its answer and the disclaimer. Used by the page and the sheet. */
export default function AskPanel({
  passageRef = null,
  onClearPassage,
  onOpenReference,
  suggestions = [],
}: AskPanelProps) {
  const [question, setQuestion] = useState("");
  const { state, ask } = useAsk();
  const loading = state.status === "loading";

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed) ask({ question: trimmed, passageRef: passageRef ?? undefined });
  }

  return (
    <div className="space-y-4">
      {!ASK_ENABLED && (
        <p className="rounded-xl bg-[var(--color-card-muted)] p-3.5 text-sm leading-relaxed text-[var(--color-ink)]">
          <span className="font-semibold">Coming soon.</span> Ask is not switched on yet, so
          questions can&apos;t be sent.
        </p>
      )}

      <form onSubmit={submit} className="space-y-3">
        {passageRef && (
          <div className="inline-flex items-center rounded-full bg-[var(--color-card-muted)] pl-4 text-sm font-medium">
            About {passageRef}
            <button
              type="button"
              onClick={onClearPassage}
              aria-label={`Ask about the whole Bible, not just ${passageRef}`}
              className={`flex h-11 w-11 items-center justify-center rounded-full ${FOCUS_RING}`}
            >
              <X size={15} color="var(--color-ink-muted)" />
            </button>
          </div>
        )}
        {/* 16px text: anything smaller makes iOS zoom in on focus. */}
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={MAX_QUESTION_LENGTH}
          rows={3}
          aria-label="Your question"
          aria-describedby="ask-disclaimer"
          placeholder={passageRef ? "What would you like to know?" : "What does the Bible say about…"}
          className={`block w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-base ${FOCUS_RING}`}
        />
        {suggestions.length > 0 && (
          <ul aria-label="Example questions" className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => setQuestion(suggestion)}
                  className={`min-h-11 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2 text-left text-sm text-[var(--color-ink)] ${FOCUS_RING}`}
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="submit"
          disabled={!ASK_ENABLED || loading || !question.trim()}
          className={`min-h-11 w-full rounded-xl bg-[var(--color-gold)] p-3 text-sm font-semibold text-white focus-visible:ring-offset-2 disabled:opacity-60 ${FOCUS_RING}`}
        >
          {!ASK_ENABLED ? "Coming soon" : loading ? "Searching the Scriptures…" : "Ask"}
        </button>
      </form>

      <div aria-live="polite" aria-busy={loading}>
        {loading && (
          <div className="space-y-3">
            <p className="sr-only">Looking for an answer</p>
            {["w-full", "w-11/12", "w-2/3"].map((width) => (
              <div
                key={width}
                className={`h-4 rounded bg-[var(--color-card-muted)] motion-safe:animate-pulse ${width}`}
              />
            ))}
          </div>
        )}
        {state.status === "failed" && <FormBanner tone="error">{state.message}</FormBanner>}
        {state.status === "answered" && (
          <AskAnswerCard result={state.result} onOpenReference={onOpenReference} />
        )}
      </div>

      <div
        id="ask-disclaimer"
        className="space-y-2 text-xs leading-relaxed text-[var(--color-ink-muted)]"
      >
        <p>
          Answers are written by AI from the King James Version and can be wrong. They are not
          pastoral or doctrinal authority, so check the passages and talk with your pastor. Your
          question is sent to an outside AI company. Please leave out private details.
        </p>
        <p>You can ask 15 questions a day, and up to 3 about any one verse or passage.</p>
        <p>
          In crisis, or thinking about harming yourself?{" "}
          <a
            href="tel:988"
            className={`rounded font-semibold text-[var(--color-gold-dark)] underline ${FOCUS_RING}`}
          >
            Call or text 988
          </a>{" "}
          (US), or call your local emergency services.
        </p>
      </div>
    </div>
  );
}
