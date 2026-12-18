import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

// speechSynthesis wrapper (05d, section 5d.5). `supported` is false during server
// rendering and true in a browser that has window.speechSynthesis. `speak` does
// nothing when read aloud is off or speech is not supported. Otherwise it stops
// anything still playing and speaks one utterance.

const subscribe = () => () => {};
const getSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
const getServerSupported = () => false;

// The first English voice that runs on the device, else null (the browser's default).
function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang.toLowerCase().startsWith("en") && v.localService) ?? null;
}

export function useSpeech(enabled: boolean): {
  supported: boolean;
  speak: (text: string) => void;
  cancel: () => void;
} {
  const supported = useSyncExternalStore(subscribe, getSupported, getServerSupported);

  // Refs keep speak and cancel the same functions between renders, so an effect
  // that depends on them does not run again by itself.
  const enabledRef = useRef(enabled);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    enabledRef.current = enabled;
    // Turning read aloud off stops what is playing.
    if (!enabled && supported) window.speechSynthesis.cancel();
  }, [enabled, supported]);

  const cancel = useCallback(() => {
    if (!getSupported()) return;
    window.speechSynthesis.cancel();
  }, []);

  const speak = useCallback((text: string) => {
    if (!enabledRef.current || !getSupported()) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    // Held in a ref so the browser does not garbage-collect it mid-sentence.
    utteranceRef.current = utterance;
    synth.speak(utterance);
  }, []);

  // Leaving the screen stops any speech still playing.
  useEffect(() => cancel, [cancel]);

  return { supported, speak, cancel };
}
