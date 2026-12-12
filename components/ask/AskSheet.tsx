"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import AskPanel from "@/components/ask/AskPanel";

interface AskSheetProps {
  open: boolean;
  /** The passage the question is about, or null for the whole Bible. */
  passageRef: string | null;
  onClearPassage: () => void;
  onClose: () => void;
  onOpenReference: (ref: string) => void;
}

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

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      input.current?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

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
            className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]"
          >
            <X size={20} color="var(--color-ink-muted)" />
          </button>
        </div>

        <div className="p-5">
          <AskPanel
            inputRef={input}
            passageRef={passageRef}
            onClearPassage={onClearPassage}
            onOpenReference={onOpenReference}
          />
        </div>
      </div>
    </dialog>
  );
}
