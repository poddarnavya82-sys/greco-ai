import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceKind = "girl" | "boy";
export type VoiceSettings = { voice: VoiceKind; speak: boolean };

const KEY = "greco.voice";
const GIRL = /\b(female|woman|girl|samantha|zira|victoria|karen|susan|aria|jenny|moira|tessa|fiona|heera|swara|lekha|kalpana)\b/i;
const BOY = /\b(male|man|boy|daniel|david|alex|fred|guy|mark|george|james|rishi|ravi|hemant|madhur|aaron|arthur)\b/i;

/** Remembers whether Greco reads replies aloud and in which voice. */
export function useVoiceSettings() {
  const [settings, setSettings] = useState<VoiceSettings>({ voice: "girl", speak: true });
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved && typeof saved === "object") {
        setSettings({
          voice: "voice" in saved && saved.voice === "boy" ? "boy" : "girl",
          speak: !("speak" in saved && saved.speak === false),
        });
      }
    } catch {
      /* keep the defaults */
    }
  }, []);
  const update = useCallback((patch: Partial<VoiceSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  return [settings, update] as const;
}

function plain(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#*_`>|~]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

let primed = false;
/** Call from a tap: phones only let a page speak once a tap has started speech. */
export function primeSpeech() {
  if (primed || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  primed = true;
  const quiet = new SpeechSynthesisUtterance(".");
  quiet.volume = 0;
  window.speechSynthesis.speak(quiet);
}

/** Splits text into short pieces: browsers cut off one long spoken piece. */
export function speechChunks(clean: string, max = 220): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const sentence of clean.match(/[^.!?\u0964]+[.!?\u0964]*\s*/g) ?? [clean]) {
    for (let i = 0; i < sentence.length; i += max) {
      const part = sentence.slice(i, i + max);
      if (current && current.length + part.length > max) {
        chunks.push(current.trim());
        current = "";
      }
      current += part;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/** Reads text aloud in a boy or girl voice. Returns false when this browser cannot speak. */
export function speak(text: string, kind: VoiceKind, onStart: () => void, onEnd: () => void): boolean {
  if (!("speechSynthesis" in window)) return false;
  const clean = plain(text).slice(0, 1500);
  if (!clean) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const lang = /[\u0900-\u097F]/.test(clean) ? "hi" : "en";
  const voices = synth.getVoices();
  const inLang = voices.filter((v) => v.lang.toLowerCase().startsWith(lang));
  const pool = inLang.length > 0 ? inLang : voices;
  const match = pool.find((v) => (kind === "girl" ? GIRL : BOY).test(v.name));
  const voice = match ?? pool.find((v) => !(kind === "girl" ? BOY : GIRL).test(v.name)) ?? pool[0];
  const chunks = speechChunks(clean);
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    onEnd();
  };
  chunks.forEach((chunk, i) => {
    const utterance = new SpeechSynthesisUtterance(chunk);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = lang === "hi" ? "hi-IN" : "en-US";
    }
    // When the device has no voice of that kind, the pitch still tells the two apart.
    utterance.pitch = kind === "girl" ? (match ? 1.2 : 1.6) : match ? 0.9 : 0.6;
    utterance.rate = 1;
    if (i === 0) utterance.onstart = onStart;
    if (i === chunks.length - 1) utterance.onend = finish;
    utterance.onerror = finish;
    synth.speak(utterance);
  });
  return true;
}

type RecEvent = {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
};
type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: RecEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
};

function recognizer(): (new () => Rec) | null {
  const w = window as unknown as Record<string, unknown>;
  const ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
  return typeof ctor === "function" ? (ctor as new () => Rec) : null;
}

/** Listens through the microphone and hands over what was said. */
export function useSpeechInput(onFinal: (text: string) => void, onError: (message: string) => void) {
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const rec = useRef<Rec | null>(null);
  const cb = useRef({ onFinal, onError });
  cb.current = { onFinal, onError };

  const stop = useCallback(() => rec.current?.stop(), []);
  const start = useCallback(() => {
    const Ctor = recognizer();
    if (!Ctor) {
      cb.current.onError("This browser can't listen. Try Chrome, or type your message.");
      return;
    }
    stopSpeaking();
    const r = new Ctor();
    let finalText = "";
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const said = result?.[0]?.transcript ?? "";
        if (result?.isFinal) finalText += said;
        else interim += said;
      }
      setHeard(finalText + interim);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        cb.current.onError("Greco needs permission to use the microphone.");
    };
    r.onend = () => {
      setListening(false);
      setHeard("");
      rec.current = null;
      if (finalText.trim()) cb.current.onFinal(finalText.trim());
    };
    rec.current = r;
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
    }
  }, []);
  useEffect(() => () => rec.current?.stop(), []);
  return { listening, heard, start, stop };
}
