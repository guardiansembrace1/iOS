"use client";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp, X } from "lucide-react";
import FormBanner from "@/components/auth/FormBanner";
import SignInRequired from "@/components/auth/SignInRequired";
import AskAnswerCard from "@/components/ask/AskAnswerCard";
import { useAskThread, type AskTurn } from "@/components/ask/useAskThread";
import { ASK_ENABLED, DAILY_QUESTIONS, MAX_QUESTION_LENGTH, QUESTIONS_PER_PASSAGE } from "@/lib/ask";
import { useSession } from "@/lib/useSession";

interface AskPanelProps {
  /** The passage the question is about, or null for the whole Bible. */
  passageRef?: string | null;
  onClearPassage?: () => void;
  onOpenReference: (ref: string) => void;
  /** Questions to offer before the first one. Tapping one asks it. */
  suggestions?: string[];
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]";

/** The conversation, the question box and the notes about answers. Used by the page and the sheets. */
/** Ask needs an account (it keeps the day's questions), so a signed-out reader is asked to sign in. */
export default function AskPanel(props: AskPanelProps) {
  const session = useSession();
  const pathname = usePathname();
  if (session === "loading") return null;
  if (session === "signed-out") {
    return (
      <SignInRequired
        reason="Sign in to ask questions about the Bible. It's free, and keeps your 15 questions a day."
        returnTo={`${pathname}${window.location.search}`}
      />
    );
  }
  return <AskConversation {...props} />;
}

function AskConversation({
  passageRef = null,
  onClearPassage,
  onOpenReference,
  suggestions = [],
}: AskPanelProps) {
  const [question, setQuestion] = useState("");
  const { turns, busy, questionsLeft, ask } = useAskThread();
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the newest question and its answer in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy || !ASK_ENABLED) return;
    ask({ question: trimmed, passageRef: passageRef ?? undefined });
    setQuestion("");
  }

  return (
    <div className="flex min-h-full flex-col">
      {!ASK_ENABLED && (
        <p className="mb-4 rounded-xl bg-[var(--color-card-muted)] p-3.5 text-sm leading-relaxed text-[var(--color-ink)]">
          <span className="font-semibold">Coming soon.</span> Ask is not switched on yet, so
          questions can&apos;t be sent.
        </p>
      )}

      {turns.length === 0 && suggestions.length > 0 && (
        <div className="mb-4">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Try asking
          </h3>
          <ul className="space-y-2">
            {suggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => send(suggestion)}
                  disabled={!ASK_ENABLED}
                  className={`flex min-h-11 w-full items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2.5 text-left text-sm text-[var(--color-ink)] shadow-sm disabled:opacity-60 ${FOCUS_RING}`}
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ol className="flex-1 space-y-4" aria-label="Questions and answers" aria-live="polite">
        {turns.map((turn) => (
          <Turn key={turn.id} turn={turn} onOpenReference={onOpenReference} />
        ))}
      </ol>
      <div ref={endRef} />

      <AboutAnswers />

      <div className="sticky bottom-0 -mx-5 mt-4 border-t border-[var(--color-border)] bg-[var(--color-bg)] px-5 pb-3 pt-3">
        <Composer
          question={question}
          onChange={setQuestion}
          onSend={() => send(question)}
          busy={busy}
          passageRef={passageRef}
          onClearPassage={onClearPassage}
        />
        <p className="mt-1.5 text-center text-[11px] text-[var(--color-ink-muted)]">
          {questionsLeft === null
            ? `${DAILY_QUESTIONS} questions a day`
            : `${questionsLeft} of ${DAILY_QUESTIONS} questions left today`}
          {passageRef && ` · ${QUESTIONS_PER_PASSAGE} per passage`}
        </p>
      </div>
    </div>
  );
}

function Turn({ turn, onOpenReference }: { turn: AskTurn; onOpenReference: (ref: string) => void }) {
  return (
    <li className="space-y-2">
      <div className="ml-10 rounded-2xl rounded-tr-md bg-[var(--color-bg-dark)] px-4 py-2.5 text-[15px] leading-relaxed text-white">
        {turn.passageRef && (
          <span className="mb-0.5 block text-[11px] font-semibold text-[var(--color-gold)]">
            About {turn.passageRef}
          </span>
        )}
        {turn.question}
      </div>
      {turn.status === "loading" && (
        <div className="mr-10 flex items-center gap-2 rounded-2xl rounded-tl-md border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3 text-sm text-[var(--color-ink-muted)]">
          <span className="flex gap-1" aria-hidden>
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                className="h-1.5 w-1.5 rounded-full bg-[var(--color-gold)] motion-safe:animate-bounce"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </span>
          Searching the Scriptures…
        </div>
      )}
      {turn.status === "failed" && <FormBanner tone="error">{turn.message}</FormBanner>}
      {turn.status === "answered" && (
        <div className="mr-4">
          <AskAnswerCard result={turn.result} onOpenReference={onOpenReference} />
        </div>
      )}
    </li>
  );
}

interface ComposerProps {
  question: string;
  onChange: (value: string) => void;
  onSend: () => void;
  busy: boolean;
  passageRef: string | null;
  onClearPassage?: () => void;
}

function Composer({ question, onChange, onSend, busy, passageRef, onClearPassage }: ComposerProps) {
  const left = MAX_QUESTION_LENGTH - question.length;

  function submit(event: FormEvent) {
    event.preventDefault();
    onSend();
  }

  // Enter sends; Shift+Enter starts a new line.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSend();
    }
  }

  return (
    <form onSubmit={submit}>
      {passageRef && (
        <div className="mb-2 inline-flex items-center rounded-full bg-[var(--color-card-muted)] pl-3.5 text-xs font-medium text-[var(--color-ink)]">
          About {passageRef}
          {onClearPassage && (
            <button
              type="button"
              onClick={onClearPassage}
              aria-label={`Ask about the whole Bible, not just ${passageRef}`}
              className={`flex h-11 w-11 items-center justify-center rounded-full ${FOCUS_RING}`}
            >
              <X size={14} color="var(--color-ink-muted)" aria-hidden />
            </button>
          )}
        </div>
      )}
      <div className="flex items-end gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-1.5 pl-3.5 focus-within:ring-2 focus-within:ring-[var(--color-gold-dark)]">
        {/* 16px text: anything smaller makes iOS zoom in on focus. */}
        <textarea
          value={question}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          maxLength={MAX_QUESTION_LENGTH}
          rows={1}
          aria-label="Your question"
          aria-describedby="ask-about-answers"
          placeholder={passageRef ? "What would you like to know?" : "Ask about the Bible…"}
          className="max-h-32 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-base text-[var(--color-ink)] outline-none [field-sizing:content] placeholder:text-[var(--color-ink-muted)]"
        />
        <button
          type="submit"
          disabled={!ASK_ENABLED || busy || !question.trim()}
          aria-label={busy ? "Waiting for the answer" : "Ask"}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-gold)] text-white transition-opacity disabled:opacity-40 ${FOCUS_RING}`}
        >
          <ArrowUp size={20} aria-hidden />
        </button>
      </div>
      {left <= 50 && (
        <p className="mt-1 text-right text-[11px] text-[var(--color-ink-muted)]" aria-live="polite">
          {left} characters left
        </p>
      )}
    </form>
  );
}

/** What people should know about the answers. Folded away, except the crisis line. */
function AboutAnswers() {
  return (
    <div id="ask-about-answers" className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
      <details className="group">
        <summary
          className={`flex min-h-11 cursor-pointer list-none items-center font-semibold text-[var(--color-ink)] ${FOCUS_RING}`}
        >
          About these answers
          <span className="ml-1 transition-transform group-open:rotate-90" aria-hidden>
            ›
          </span>
        </summary>
        <div className="space-y-2 pb-2">
          <p>
            Answers are written by AI from the King James Version and can be wrong. They are not
            pastoral or doctrinal authority, so check the passages and talk with your pastor.
          </p>
          <p>
            Your question is sent to an outside AI company. Please leave out private details.
          </p>
          <p>
            You can ask {DAILY_QUESTIONS} questions a day, and up to {QUESTIONS_PER_PASSAGE} about
            any one verse or passage. They come back at midnight.
          </p>
        </div>
      </details>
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
  );
}
