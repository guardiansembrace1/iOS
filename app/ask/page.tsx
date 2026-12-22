"use client";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import AskPanel from "@/components/ask/AskPanel";

const SUGGESTIONS = [
  "What does the Bible say about forgiveness?",
  "How should I pray when I'm anxious?",
  "What does it mean to love your neighbour?",
  "Who was Moses?",
];

export default function AskPage() {
  const router = useRouter();

  return (
    <div className="flex min-h-full flex-col px-5 pt-6">
      <header className="mb-5 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-bg-dark)]">
          <Sparkles size={20} color="var(--color-gold)" aria-hidden />
        </div>
        <div>
          <h1 className="font-[family-name:var(--font-heading)] text-2xl leading-tight text-[var(--color-ink)]">
            Ask the Scriptures
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
            Answers come only from the King James Bible, with every passage shown so you can read it
            yourself.
          </p>
        </div>
      </header>
      <div className="flex-1">
        <AskPanel
          suggestions={SUGGESTIONS}
          onOpenReference={(ref) => router.push(`/bible?ref=${encodeURIComponent(ref)}`)}
        />
      </div>
    </div>
  );
}
