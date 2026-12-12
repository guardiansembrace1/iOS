import { createDeviceStore, isListOf } from "./device-store";

export interface SavedVerse {
  ref: string;
  text: string;
}

const store = createDeviceStore<SavedVerse[]>(
  "ge.saved-verses",
  [],
  isListOf<SavedVerse>("ref", "text")
);

/** Verses saved on this device, newest first. */
export function useSavedVerses() {
  const saved = store.useValue();

  function toggle({ ref, text }: SavedVerse) {
    const others = saved.filter((verse) => verse.ref !== ref);
    store.set(others.length < saved.length ? others : [{ ref, text }, ...saved]);
  }

  return { saved, isSaved: (ref: string) => saved.some((verse) => verse.ref === ref), toggle };
}
