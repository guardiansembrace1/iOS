"use client";
import { useRouter } from "next/navigation";
import AskPanel from "@/components/ask/AskPanel";

const SUGGESTIONS = [
  "What does the Bible say about forgiveness?",
  "How should I pray?",
  "Who was Moses?",
];

export default function AskPage() {
  const router = useRouter();

  return (
    <div className="px-5 pb-10 pt-6">
      <h1 className="font-[family-name:var(--font-heading)] text-2xl text-[var(--color-ink)]">
        Ask the Scriptures
      </h1>
      <p className="mb-5 mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
        Ask a question and get an answer drawn only from the Bible, with the passages it came from.
      </p>
      <AskPanel
        suggestions={SUGGESTIONS}
        onOpenReference={(ref) => router.push(`/bible?ref=${encodeURIComponent(ref)}`)}
      />
    </div>
  );
}
