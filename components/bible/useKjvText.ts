"use client";
import { useEffect, useState } from "react";
import { loadChapter, parseReference, verseText } from "@/lib/bible";

type KjvText = { status: "loading" } | { status: "ready"; text: string } | { status: "missing" };

/**
 * The KJV text of a reference such as "Isaiah 6:6-7". A passage that runs into
 * the next chapter shows to the end of its first chapter, followed by "…".
 */
export function useKjvText(ref: string): KjvText {
  const [state, setState] = useState<{ ref: string; value: KjvText }>({
    ref,
    value: { status: "loading" },
  });

  useEffect(() => {
    let active = true;
    const crossesChapter = /-\d+:\d+$/.test(ref);
    const location = parseReference(ref.replace(/-\d+:\d+$/, ""));
    const settle = (value: KjvText) => active && setState({ ref, value });
    if (!location) {
      settle({ status: "missing" });
      return;
    }
    loadChapter(location.book, location.chapter)
      .then((verses) => {
        const start = location.verses?.start ?? 1;
        const end = crossesChapter ? verses.length : (location.verses?.end ?? verses.length);
        const text = verses
          .filter((v) => v.number >= start && v.number <= end)
          .map(verseText)
          .join(" ");
        settle(text ? { status: "ready", text: crossesChapter ? `${text} …` : text } : { status: "missing" });
      })
      .catch(() => settle({ status: "missing" }));
    return () => {
      active = false;
    };
  }, [ref]);

  return state.ref === ref ? state.value : { status: "loading" };
}
