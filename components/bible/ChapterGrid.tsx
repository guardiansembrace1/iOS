import BackBar, { FOCUS_RING } from "@/components/bible/BackBar";
import { referenceFor, type Book } from "@/lib/bible";

interface ChapterGridProps {
  book: Book;
  /** The chapter last read, if it is in this book. */
  currentChapter?: number;
  onSelect: (chapter: number) => void;
  onBack: () => void;
}

export default function ChapterGrid({ book, currentChapter, onSelect, onBack }: ChapterGridProps) {
  return (
    <div className="flex h-full flex-col">
      <BackBar title={book.name} backLabel="Back to all books" onBack={onBack} />
      <div className="flex-1 overflow-y-auto p-5">
        <p className="mb-3 text-sm text-[var(--color-ink-muted)]">Choose a chapter</p>
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: book.chapters }, (_, i) => i + 1).map((chapter) => (
            <button
              key={chapter}
              type="button"
              onClick={() => onSelect(chapter)}
              aria-label={referenceFor(book, chapter)}
              aria-current={chapter === currentChapter || undefined}
              className={`aspect-square min-h-11 rounded-xl text-sm font-semibold ${FOCUS_RING} ${
                chapter === currentChapter
                  ? "bg-[var(--color-gold)] text-white"
                  : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-ink)]"
              }`}
            >
              {chapter}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
