"use client";
import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import BackBar, { FOCUS_RING } from "@/components/bible/BackBar";
import { BOOKS, type Book, type Testament } from "@/lib/bible";

interface BookListProps {
  /** The book to mark, and whose testament opens first. */
  current?: Book;
  onSelect: (book: Book) => void;
  onBack: () => void;
}

const TESTAMENTS: { id: Testament; label: string }[] = [
  { id: "OT", label: "Old Testament" },
  { id: "NT", label: "New Testament" },
];

export default function BookList({ current, onSelect, onBack }: BookListProps) {
  const [testament, setTestament] = useState<Testament>(current?.testament ?? "OT");
  const [query, setQuery] = useState("");

  // A search covers both testaments.
  const search = query.trim().toLowerCase();
  const books = BOOKS.filter((book) =>
    search ? book.name.toLowerCase().includes(search) : book.testament === testament
  );

  return (
    <div className="flex h-full flex-col">
      <BackBar title="Books of the Bible" backLabel="Back to the cover" onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-5 pb-8 pt-4">
        <div className="relative mb-3">
          <Search
            size={16}
            aria-hidden
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search books"
            placeholder="Search books"
            className={`min-h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] py-2.5 pl-9 pr-3 text-base ${FOCUS_RING}`}
          />
        </div>

        {!search && (
          <div className="mb-4 flex rounded-full bg-[var(--color-card-muted)] p-1">
            {TESTAMENTS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={testament === id}
                onClick={() => setTestament(id)}
                className={`min-h-11 flex-1 rounded-full text-sm font-semibold ${FOCUS_RING} ${
                  testament === id
                    ? "bg-[var(--color-card)] text-[var(--color-ink)] shadow-sm"
                    : "text-[var(--color-ink-muted)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {books.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--color-ink-muted)]">
            No book matches “{query.trim()}”.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]">
            {books.map((book) => (
              <li key={book.slug}>
                <button
                  type="button"
                  onClick={() => onSelect(book)}
                  className={`flex min-h-12 w-full items-center gap-2 px-4 text-left focus-visible:ring-inset ${FOCUS_RING}`}
                >
                  <span
                    className={`flex-1 text-[15px] ${
                      book.slug === current?.slug
                        ? "font-semibold text-[var(--color-gold-dark)]"
                        : "text-[var(--color-ink)]"
                    }`}
                  >
                    {book.name}
                  </span>
                  <span className="text-xs text-[var(--color-ink-muted)]">{book.chapters} ch</span>
                  <ChevronRight size={16} color="var(--color-ink-muted)" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
