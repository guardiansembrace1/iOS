"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import BibleCover from "@/components/bible/BibleCover";
import BookList from "@/components/bible/BookList";
import ChapterGrid from "@/components/bible/ChapterGrid";
import ChapterReader from "@/components/bible/ChapterReader";
import {
  getBook,
  parseReference,
  referenceFor,
  type Book,
  type PassageLocation,
} from "@/lib/bible";
import { lastPlace } from "@/lib/reading-place";

/** Each screen leads to the next one, and its back button to the one before. */
type Screen =
  | { name: "cover" }
  | { name: "books" }
  | { name: "chapters"; book: Book }
  | { name: "reader"; location: PassageLocation };

export default function BiblePage() {
  return (
    <Suspense>
      <BibleFromAddress />
    </Suspense>
  );
}

/** /bible opens on the cover; /bible?ref=John 3:16 opens on that passage. */
function BibleFromAddress() {
  const ref = useSearchParams().get("ref");
  return <Bible key={ref} linked={ref ? parseReference(ref) : null} />;
}

function Bible({ linked }: { linked: PassageLocation | null }) {
  const [screen, setScreen] = useState<Screen>(
    linked ? { name: "reader", location: linked } : { name: "cover" }
  );
  const open = (location: PassageLocation) => setScreen({ name: "reader", location });

  const place = lastPlace.useValue();
  const lastBook = place ? getBook(place.slug) : undefined;
  const last =
    place && lastBook && place.chapter >= 1 && place.chapter <= lastBook.chapters
      ? { book: lastBook, chapter: place.chapter }
      : undefined;

  switch (screen.name) {
    case "cover":
      return (
        <BibleCover
          onStart={() => setScreen({ name: "books" })}
          continueRef={last && referenceFor(last.book, last.chapter)}
          onContinue={() => last && open(last)}
        />
      );
    case "books":
      return (
        <BookList
          current={last?.book}
          onSelect={(book) => setScreen({ name: "chapters", book })}
          onBack={() => setScreen({ name: "cover" })}
        />
      );
    case "chapters":
      return (
        <ChapterGrid
          book={screen.book}
          currentChapter={last?.book === screen.book ? last.chapter : undefined}
          onSelect={(chapter) => open({ book: screen.book, chapter })}
          onBack={() => setScreen({ name: "books" })}
        />
      );
    case "reader":
      return (
        <ChapterReader
          location={screen.location}
          onNavigate={open}
          onOpenChapters={() => setScreen({ name: "chapters", book: screen.location.book })}
        />
      );
  }
}
