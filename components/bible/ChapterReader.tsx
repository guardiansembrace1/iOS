"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles, Type, WifiOff } from "lucide-react";
import AskPanel from "@/components/ask/AskPanel";
import BackBar, { FOCUS_RING } from "@/components/bible/BackBar";
import ChapterText from "@/components/bible/ChapterText";
import ListenButton from "@/components/ListenButton";
import VerseSheet from "@/components/bible/VerseSheet";
import BottomSheet from "@/components/BottomSheet";
import {
  BOOKS,
  TOTAL_CHAPTERS,
  loadChapter,
  parseReference,
  referenceFor,
  stepChapter,
  verseText,
  type PassageLocation,
  type Verse,
} from "@/lib/bible";
import { useChapterNotes } from "@/lib/notes";
import { lastPlace, textSize } from "@/lib/reading-place";
import { useSavedVerses } from "@/lib/saved-verses";
import { useProfile } from "@/lib/useProfile";

interface ChapterReaderProps {
  location: PassageLocation;
  onNavigate: (location: PassageLocation) => void;
  onOpenChapters: () => void;
}

const SIZES = [
  { label: "S", className: "text-[15px] leading-[1.8]" },
  { label: "M", className: "text-[17px] leading-[1.9]" },
  { label: "L", className: "text-[20px] leading-[1.95]" },
];

const stepButton = `flex min-h-12 min-w-0 flex-1 items-center gap-1 px-3 text-sm font-semibold text-[var(--color-ink)] focus-visible:ring-inset disabled:opacity-30 ${FOCUS_RING}`;

/** One chapter, with the tools for reading it. */
export default function ChapterReader({ location, onNavigate, onOpenChapters }: ChapterReaderProps) {
  const { book, chapter, verses: highlight } = location;
  const chapterRef = referenceFor(book, chapter);

  const { userId } = useProfile();
  const { notes, add } = useChapterNotes(userId, chapterRef);
  const { saved } = useSavedVerses();
  const size = SIZES[textSize.useValue()] ?? SIZES[1];

  const [activeVerse, setActiveVerse] = useState<Verse | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [askPassage, setAskPassage] = useState<string | null>(null);
  // Index (within this chapter's verses) of the verse being read aloud, if any.
  const [readingIndex, setReadingIndex] = useState<number | null>(null);

  // Stored with the chapter it belongs to, so "still loading" is derived and
  // the previous chapter's text never shows under the new heading.
  const [result, setResult] = useState<{ ref: string; verses?: Verse[] } | null>(null);
  const loaded = result?.ref === chapterRef ? result : null;
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const ref = referenceFor(book, chapter);
    loadChapter(book, chapter)
      .then((verses) => {
        if (active) setResult({ ref, verses });
      })
      .catch(() => {
        if (active) setResult({ ref });
      });

    lastPlace.set({ slug: book.slug, chapter });
    scroller.current?.scrollTo({ top: 0 });
    return () => {
      active = false;
    };
  }, [book, chapter]);

  // While reading aloud, keep the verse being spoken in view.
  const readingVerse =
    readingIndex === null ? null : (loaded?.verses?.[readingIndex]?.number ?? null);
  useEffect(() => {
    if (readingVerse === null) return;
    document
      .getElementById(`verse-${readingVerse}`)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [readingVerse]);

  // Bring the verses that were asked for into view, once they are on the page.
  useEffect(() => {
    if (!loaded?.verses || !highlight) return;
    const verse = document.getElementById(`verse-${highlight.start}`);
    verse?.scrollIntoView({ block: "center" });
    verse?.focus({ preventScroll: true });
  }, [loaded, highlight]);

  function openAsk(passage: string) {
    setActiveVerse(null);
    setAskPassage(passage);
    setAskOpen(true);
  }

  function openReference(ref: string) {
    const found = parseReference(ref);
    if (!found) return;
    setAskOpen(false);
    onNavigate(found);
  }

  const previous = stepChapter(book, chapter, -1);
  const next = stepChapter(book, chapter, 1);
  const marked = new Set(
    [...notes.map((note) => note.verse_ref), ...saved.map((verse) => verse.ref)]
      .filter((ref) => ref.startsWith(`${chapterRef}:`))
      .map((ref) => Number(ref.slice(chapterRef.length + 1)))
  );

  return (
    <div className="flex h-full flex-col">
      <BackBar
        title={chapterRef}
        backLabel={`Back to the chapters of ${book.name}`}
        onBack={onOpenChapters}
        onTitle={onOpenChapters}
      >
        <button
          type="button"
          onClick={() => openAsk(chapterRef)}
          className={`flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-semibold text-[var(--color-gold-dark)] ${FOCUS_RING}`}
        >
          <Sparkles size={15} aria-hidden /> Ask
        </button>
        <button
          type="button"
          onClick={() => textSize.set((SIZES.indexOf(size) + 1) % SIZES.length)}
          aria-label={`Text size ${size.label}. Change it`}
          className={`flex min-h-11 items-center gap-1 rounded-full bg-[var(--color-card-muted)] px-3 text-xs font-medium ${FOCUS_RING}`}
        >
          <Type size={13} aria-hidden /> {size.label}
        </button>
      </BackBar>

      <div ref={scroller} className="flex-1 overflow-y-auto px-5 pb-10 pt-4">
        {/* Reads the chapter with the phone's own voice. The key makes it stop when the chapter changes. */}
        <div className="mb-4 min-h-11">
          <ListenButton
            key={chapterRef}
            verses={loaded?.verses?.map(verseText) ?? []}
            onVerse={setReadingIndex}
          />
        </div>

        {!loaded && (
          <div className="animate-pulse space-y-3">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="h-4 rounded bg-[var(--color-card-muted)]" />
            ))}
          </div>
        )}
        {loaded && !loaded.verses && (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            Could not load this chapter. Please try again.
          </p>
        )}
        {loaded?.verses && (
          <ChapterText
            verses={loaded.verses}
            className={size.className}
            highlight={highlight}
            reading={readingVerse}
            marked={marked}
            onSelect={setActiveVerse}
          />
        )}

        {notes.length > 0 && (
          <section className="mt-6 space-y-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Your notes on this chapter
            </h2>
            {notes.map((note) => (
              <div
                key={note.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3"
              >
                <p className="mb-1 text-xs font-semibold text-[var(--color-gold-dark)]">
                  {note.verse_ref}
                </p>
                <p className="text-sm text-[var(--color-ink)]">{note.note_text}</p>
              </div>
            ))}
          </section>
        )}

        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
          <WifiOff size={18} color="var(--color-ink-muted)" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-[var(--color-ink)]">Works without signal</p>
            <p className="text-xs text-[var(--color-ink-muted)]">
              All {TOTAL_CHAPTERS.toLocaleString()} chapters across {BOOKS.length} books are stored
              on the phone
            </p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Chapters"
        className="flex shrink-0 divide-x divide-[var(--color-border)] border-t border-[var(--color-border)] bg-[var(--color-card)]"
      >
        <button
          type="button"
          onClick={() => previous && onNavigate(previous)}
          disabled={!previous}
          className={stepButton}
        >
          <ChevronLeft size={18} className="shrink-0" aria-hidden />
          <span className="truncate">
            {previous ? referenceFor(previous.book, previous.chapter) : "Start"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => next && onNavigate(next)}
          disabled={!next}
          className={`${stepButton} justify-end`}
        >
          <span className="truncate">{next ? referenceFor(next.book, next.chapter) : "End"}</span>
          <ChevronRight size={18} className="shrink-0" aria-hidden />
        </button>
      </nav>

      {activeVerse && (
        <VerseSheet
          verse={{
            ref: referenceFor(book, chapter, activeVerse.number),
            text: verseText(activeVerse),
          }}
          notesInAccount={userId !== null}
          onAddNote={(text) => add(referenceFor(book, chapter, activeVerse.number), text)}
          onAsk={() => openAsk(referenceFor(book, chapter, activeVerse.number))}
          onClose={() => setActiveVerse(null)}
        />
      )}

      <BottomSheet open={askOpen} title="Ask" onClose={() => setAskOpen(false)}>
        <AskPanel
          passageRef={askPassage}
          onClearPassage={() => setAskPassage(null)}
          onOpenReference={openReference}
        />
      </BottomSheet>
    </div>
  );
}
