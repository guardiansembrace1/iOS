"use client";
// Reads a chapter aloud with the browser's free Speech Synthesis API,
// one verse at a time so the reader can mark the verse being read.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export type SpeechStatus = "idle" | "playing" | "paused";

const noopSubscribe = () => () => {};

// Computers ship with joke voices (Bells, Zarvox, Bad News...) that sound alien,
// and the first English voice on the list is sometimes one of them. So rank the
// English voices instead of taking the first: skip novelty ones, prefer the
// natural-sounding ones, and prefer voices stored on the device so Listen still
// works with no signal.
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|rocko|eddy|flo\b|reed|sandy|shelley/i;
const NATURAL = /premium|enhanced|siri|natural|neural/i;
const PREFERRED = ["samantha", "ava", "allison", "evan", "nathan", "zoe", "alex", "google us english"];

function scoreVoice(v: SpeechSynthesisVoice): number {
  if (!v.lang?.toLowerCase().startsWith("en")) return -1;
  if (NOVELTY.test(v.name)) return -1;
  let score = 1;
  if (v.lang === "en-US") score += 2;
  if (v.localService) score += 3;
  if (NATURAL.test(v.name)) score += 10;
  const rank = PREFERRED.findIndex((name) => v.name.toLowerCase().includes(name));
  if (rank >= 0) score += 6 - Math.min(rank, 5);
  return score;
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const best = window.speechSynthesis
    .getVoices()
    .map((voice) => ({ voice, score: scoreVoice(voice) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)[0];
  return best?.voice;
}

export function useSpeech() {
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window,
    () => false
  );
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [current, setCurrent] = useState<number | null>(null);
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setStatus("idle");
    setCurrent(null);
  }, []);

  const play = useCallback((verses: string[], start = 0) => {
    const synth = window.speechSynthesis;
    run.current += 1;
    const token = run.current;
    synth.cancel();
    const voice = pickVoice();

    const speakFrom = (i: number) => {
      if (token !== run.current) return;
      if (i >= verses.length) {
        setStatus("idle");
        setCurrent(null);
        return;
      }
      const u = new SpeechSynthesisUtterance(verses[i]);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? "en-US";
      u.rate = 0.95;
      u.onstart = () => token === run.current && setCurrent(i);
      u.onend = () => speakFrom(i + 1);
      u.onerror = (e) => {
        // "interrupted"/"canceled" come from our own stop(); anything else ends playback.
        if (token !== run.current) return;
        if (e.error === "interrupted" || e.error === "canceled") return;
        setStatus("idle");
        setCurrent(null);
      };
      setCurrent(i);
      synth.speak(u);
    };

    setStatus("playing");
    speakFrom(start);
  }, []);

  const pause = useCallback(() => {
    window.speechSynthesis.pause();
    setStatus("paused");
  }, []);

  const resume = useCallback(() => {
    window.speechSynthesis.resume();
    setStatus("playing");
  }, []);

  useEffect(() => {
    return () => {
      run.current += 1;
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  return { supported, status, current, play, pause, resume, stop };
}
