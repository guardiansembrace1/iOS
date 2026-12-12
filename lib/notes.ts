import { useEffect, useState } from "react";
import { createDeviceStore, isListOf } from "./device-store";
import { supabase } from "./supabase";

export interface Note {
  id: string;
  verse_ref: string;
  note_text: string;
}

const deviceNotes = createDeviceStore<Note[]>(
  "ge.notes",
  [],
  isListOf<Note>("id", "verse_ref", "note_text")
);

/**
 * Notes on one chapter, newest first. They are kept in the account of someone
 * signed in, and on the device for everyone else.
 */
export function useChapterNotes(userId: string | null, chapterRef: string) {
  const onDevice = deviceNotes.useValue();
  // Stored with the chapter they belong to, so another chapter never shows them.
  const [loaded, setLoaded] = useState<{ chapterRef: string; notes: Note[] } | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase
      .from("notes")
      .select("id, verse_ref, note_text")
      .eq("user_id", userId)
      .like("verse_ref", `${chapterRef}:%`)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (active) setLoaded({ chapterRef, notes: (data as Note[]) ?? [] });
      });
    return () => {
      active = false;
    };
  }, [userId, chapterRef, version]);

  /** Resolves to false when the note could not be saved. */
  async function add(verseRef: string, text: string): Promise<boolean> {
    if (!userId) {
      const note = { id: crypto.randomUUID(), verse_ref: verseRef, note_text: text };
      deviceNotes.set([note, ...deviceNotes.get()]);
      return true;
    }
    const { error } = await supabase
      .from("notes")
      .insert({ user_id: userId, verse_ref: verseRef, note_text: text });
    if (!error) setVersion((v) => v + 1);
    return !error;
  }

  const inAccount = loaded?.chapterRef === chapterRef ? loaded.notes : [];
  const notes = userId
    ? inAccount
    : onDevice.filter((note) => note.verse_ref.startsWith(`${chapterRef}:`));
  return { notes, add };
}
