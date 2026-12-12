"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A sheet over the bottom of the screen. Its content stays mounted while it is
 * closed, so nothing typed or loaded there is lost.
 *
 * A modal <dialog> supplies the focus trap, Escape to close, and returning
 * focus to whatever opened it.
 */
export default function BottomSheet({ open, title, onClose, children }: BottomSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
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
      aria-label={title}
      className="mx-auto mb-0 mt-auto max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[var(--color-bg)] text-[var(--color-ink)] shadow-2xl backdrop:bg-black/40"
    >
      <div className="safe-bottom">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg)] py-2 pl-5 pr-2">
          <h2 className="font-[family-name:var(--font-heading)] text-lg">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold-dark)]"
          >
            <X size={20} color="var(--color-ink-muted)" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </dialog>
  );
}
