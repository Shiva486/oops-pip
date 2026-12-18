import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// speechSynthesis wrapper (05d, section 5d.5). `supported` is false during server
// rendering and true in a browser that has window.speechSynthesis. `speak` does
// nothing when read aloud is off or speech is not supported. Otherwise it stops
// anything still playing and speaks one utterance.
//
// Voice (P2, see 09-build-log): a natural-sounding voice is preferred. Online
// voices send the text of Pip's line (nothing else) to the browser vendor's
// speech service. If such a voice fails, for example offline, the line is
// spoken once more with the best local voice.

const RATE = 0.95;
const PITCH = 1.1;

// Exact voice names, best first.
const PREFERRED_VOICES = [
  "Microsoft Andrew Multilingual Online (Natural) - English (United States)",
  "Google UK English Male",
  "Google US English",
] as const;

// Errors raised when speech is stopped on purpose (cancel() on a new line or on
// leaving the screen). These are not failures and are never retried.
const STOPPED_ERRORS: ReadonlySet<string> = new Set(["interrupted", "canceled"]);

const subscribe = () => () => {};
const getSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
const getServerSupported = () => false;

// Some platforms write "en_US".
const isEnUs = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase() === "en-us";

// The first English voice that runs on the device, else null (the browser's default).
// This was the only rule before P2, and it is the offline fallback.
function pickLocalVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  return voices.find((v) => v.lang.toLowerCase().startsWith("en") && v.localService) ?? null;
}

// 1. An exact name from PREFERRED_VOICES, in that order.
// 2. Any en-US voice whose name contains "Natural".
// 3. The local voice rule.
function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  for (const name of PREFERRED_VOICES) {
    const voice = voices.find((v) => v.name === name);
    if (voice) return voice;
  }
  return voices.find((v) => isEnUs(v) && v.name.includes("Natural")) ?? pickLocalVoice(voices);
}

// How often a stuck `speaking` is checked against speechSynthesis.speaking. Some
// browsers (and some online voices) never fire `end`.
const WATCHDOG_MS = 1000;

export function useSpeech(enabled: boolean): {
  supported: boolean;
  speak: (text: string) => void;
  cancel: () => void;
  speaking: boolean;      // P4: true from the utterance's start to its end
  word: number | null;    // P4: words spoken so far, or null if no `boundary` event has fired
} {
  const supported = useSyncExternalStore(subscribe, getSupported, getServerSupported);
  const [speaking, setSpeaking] = useState(false);
  const [word, setWord] = useState<number | null>(null);

  // Refs keep speak and cancel the same functions between renders, so an effect
  // that depends on them does not run again by itself.
  const enabledRef = useRef(enabled);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  // The chosen voice and the local fallback. null means the browser's default.
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const localVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    enabledRef.current = enabled;
    // Turning read aloud off stops what is playing.
    if (!enabled && supported) window.speechSynthesis.cancel();
  }, [enabled, supported]);

  // getVoices() can be empty at first (Chrome loads voices later), so pick
  // again whenever the browser says the list changed.
  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const pick = () => {
      const voices = synth.getVoices();
      voiceRef.current = pickVoice(voices);
      localVoiceRef.current = pickLocalVoice(voices);
    };
    pick();
    synth.addEventListener("voiceschanged", pick);
    return () => synth.removeEventListener("voiceschanged", pick);
  }, [supported]);

  // If the browser never fires `end`, stop showing Pip talking once the
  // synthesizer itself says it is no longer speaking.
  useEffect(() => {
    if (!speaking) return;
    const id = window.setInterval(() => {
      if (!window.speechSynthesis.speaking) {
        setSpeaking(false);
        setWord(null);
      }
    }, WATCHDOG_MS);
    return () => window.clearInterval(id);
  }, [speaking]);

  const cancel = useCallback(() => {
    if (!getSupported()) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setWord(null);
  }, []);

  const speak = useCallback((text: string) => {
    if (!enabledRef.current || !getSupported()) return;
    const synth = window.speechSynthesis;
    synth.cancel();

    // One utterance with the given voice. If it fails for a reason other than
    // being stopped on purpose, and `retry` is true, the same text is spoken
    // once more with the local voice. The retry never retries again.
    const say = (voice: SpeechSynthesisVoice | null, retry: boolean) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = RATE;
      utterance.pitch = PITCH;
      if (voice) utterance.voice = voice;
      // Only the utterance still current may change `speaking` or retry: when a
      // newer line starts, the old one's late events are ignored.
      const current = () => utteranceRef.current === utterance;
      utterance.onstart = () => {
        if (!current()) return;
        setWord(null);
        setSpeaking(true);
      };
      // Word boundaries drive Pip's mouth one word at a time. Many voices
      // (most online ones) never fire them; Pip then uses a steady loop.
      utterance.onboundary = (event) => {
        if (!current() || (event.name && event.name !== "word")) return;
        setWord((w) => (w ?? 0) + 1);
      };
      utterance.onend = () => {
        if (!current()) return;
        setSpeaking(false);
        setWord(null);
      };
      utterance.onerror = (event) => {
        if (!current()) return;
        const stopped = STOPPED_ERRORS.has(event.error);
        if (retry && !stopped && enabledRef.current) {
          say(localVoiceRef.current, false);
          return;
        }
        setSpeaking(false);
        setWord(null);
      };
      // Held in a ref so the browser does not garbage-collect it mid-sentence.
      utteranceRef.current = utterance;
      synth.speak(utterance);
    };

    const voice = voiceRef.current;
    // A retry with the same voice would fail the same way, so only a voice
    // that is not the local one gets a retry.
    say(voice, voice !== localVoiceRef.current);
  }, []);

  // Leaving the screen stops any speech still playing.
  useEffect(() => cancel, [cancel]);

  return { supported, speak, cancel, speaking, word };
}
