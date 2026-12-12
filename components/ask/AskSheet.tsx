"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import FormBanner from "@/components/auth/FormBanner";
import AskAnswerCard from "@/components/ask/AskAnswerCard";
import { useAsk } from "@/components/ask/useAsk";
import { MAX_QUESTION_LENGTH } from "@/lib/ask";

interface AskSheetProps {
  open: boolean;
  /** The passage the question is about, or null for the whole Bible. */
  passageRef: string | null;
  onClearPassage: () => void;
  onClose: () => void;
  onOpenReference: (ref: string) => void;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";

/**
 * Bottom sheet for asking a question. It stays mounted while closed, so the
 * answer is still there after following one of its references.
 *
 * A modal <dialog> supplies the focus trap, Escape to close, and returning
 * focus to whatever opened it.
 */
export default function AskSheet({
  open,
  passageRef,
  onClearPassage,
  onClose,
  onOpenReference,
}: AskSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [question, setQuestion] = useState("");
  const { state, ask } = useAsk();
  const loading = state.status === "loading";

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      input.current?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed) ask({ question: trimmed, passageRef: passageRef ?? undefined });
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => {
        // Only the backdrop is the dialog itself; the content covers the rest.
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="ask-title"
      className="mx-auto mb-0 mt-auto max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[var(--color-bg)] text-[var(--color-ink)] shadow-2xl backdrop:bg-black/40"
    >
      <div className="safe-bottom">
        <div className="sticky top-0 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg)] py-2 pl-5 pr-2">
          <h2 id="ask-title" className="font-[family-name:var(--font-heading)] text-lg">
            Ask
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`flex h-11 w-11 items-center justify-center rounded-full ${FOCUS_RING}`}
          >
            <X size={20} color="var(--color-ink-muted)" />
          </button>
        </div>

        <div className="space-y-4 p-5">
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
              ref={input}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={MAX_QUESTION_LENGTH}
              rows={3}
              aria-label="Your question"
              aria-describedby="ask-disclaimer"
              placeholder={
                passageRef ? "What would you like to know?" : "What does the Bible say about…"
              }
              className={`w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-base ${FOCUS_RING}`}
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className={`min-h-11 w-full rounded-xl bg-[var(--color-gold)] p-3 text-sm font-semibold text-white focus-visible:ring-offset-2 disabled:opacity-60 ${FOCUS_RING}`}
            >
              {loading ? "Searching the Scriptures…" : "Ask"}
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

          <p
            id="ask-disclaimer"
            className="text-xs leading-relaxed text-[var(--color-ink-muted)]"
          >
            Answers are written by AI from the King James Version and can be wrong. They are not
            pastoral or doctrinal authority, so check the passages and talk with your pastor. Your
            question is sent to Anthropic, our AI provider. Please leave out private details.
          </p>
        </div>
      </div>
    </dialog>
  );
}
