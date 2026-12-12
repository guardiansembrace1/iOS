"use client";
import { useState } from "react";
import { Bookmark, Share2, Sparkles } from "lucide-react";
import FormBanner from "@/components/auth/FormBanner";
import { FOCUS_RING } from "@/components/bible/BackBar";
import BottomSheet from "@/components/BottomSheet";
import { useSavedVerses } from "@/lib/saved-verses";
import { shareVerse } from "@/lib/share";

interface VerseSheetProps {
  verse: { ref: string; text: string };
  notesInAccount: boolean;
  /** Resolves to false when the note could not be saved. */
  onAddNote: (text: string) => Promise<boolean>;
  onAsk: () => void;
  onClose: () => void;
}

const action = `flex min-h-16 flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl bg-[var(--color-card-muted)] text-xs font-semibold text-[var(--color-ink)] ${FOCUS_RING}`;

/** What can be done with one verse: save, share, ask, or write a note. */
export default function VerseSheet({
  verse,
  notesInAccount,
  onAddNote,
  onAsk,
  onClose,
}: VerseSheetProps) {
  const { isSaved, toggle } = useSavedVerses();
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const saved = isSaved(verse.ref);

  async function saveNote() {
    setStatus("saving");
    if (await onAddNote(draft.trim())) onClose();
    else setStatus("failed");
  }

  return (
    <BottomSheet open title={verse.ref} onClose={onClose}>
      <p className="mb-4 font-[family-name:var(--font-heading)] text-base leading-relaxed">
        {verse.text}
      </p>

      <div className="mb-5 flex gap-2">
        <button type="button" onClick={() => toggle(verse)} className={action}>
          <Bookmark size={18} fill={saved ? "var(--color-gold)" : "none"} aria-hidden />
          {saved ? "Saved" : "Save"}
        </button>
        <button type="button" onClick={() => shareVerse(verse)} className={action}>
          <Share2 size={18} aria-hidden /> Share
        </button>
        <button type="button" onClick={onAsk} className={action}>
          <Sparkles size={18} aria-hidden /> Ask
        </button>
      </div>

      {status === "failed" && (
        <div className="mb-3">
          <FormBanner tone="error">Could not save your note. Please try again.</FormBanner>
        </div>
      )}
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={3}
        aria-label={`Note on ${verse.ref}`}
        placeholder="Write your note…"
        className={`mb-2 block w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-base ${FOCUS_RING}`}
      />
      <p className="mb-3 text-xs text-[var(--color-ink-muted)]">
        {notesInAccount ? "Notes are kept in your account." : "Notes are kept on this device."}
      </p>
      <button
        type="button"
        onClick={saveNote}
        disabled={status === "saving" || !draft.trim()}
        className={`min-h-11 w-full rounded-xl bg-[var(--color-gold)] text-sm font-semibold text-white focus-visible:ring-offset-2 disabled:opacity-60 ${FOCUS_RING}`}
      >
        {status === "saving" ? "Saving…" : "Save note"}
      </button>
    </BottomSheet>
  );
}
