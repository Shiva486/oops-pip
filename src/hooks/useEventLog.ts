import { useCallback, useEffect, useState } from "react";

import type { GameEvent, NewEvent } from "@/lib/engine/events";
import { loadState, saveState } from "@/lib/storage/storage";

export interface Settings {
  readAloud: boolean;
}

export interface EventLog {
  ready: boolean;              // false until localStorage has been read
  events: GameEvent[];
  settings: Settings;
  append: (event: NewEvent) => void;   // adds t, updates state, saves
  setReadAloud: (on: boolean) => void;
  clear: () => void;                   // erases events, keeps settings
}

// The log is read from localStorage in an effect and saved on every change.
// If saving fails (blocked or full), the hook keeps working from memory.
export function useEventLog(): EventLog {
  const [ready, setReady] = useState(false);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [settings, setSettings] = useState<Settings>({ readAloud: true });

  // Read in an effect, never during render, so the server-rendered page and
  // the first client render match. The three updates land in one render.
  useEffect(() => {
    const stored = loadState();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading from localStorage after mount avoids a hydration mismatch
    setEvents(stored.events);
    setSettings(stored.settings);
    setReady(true);
  }, []);

  // Not before the first read, or the empty log would overwrite the stored one.
  useEffect(() => {
    if (!ready) return;
    saveState({ version: 1, events, settings });
  }, [ready, events, settings]);

  const append = useCallback((event: NewEvent) => {
    const stamped = { ...event, t: Date.now() } as GameEvent;
    setEvents((previous) => [...previous, stamped]);
  }, []);

  const setReadAloud = useCallback((on: boolean) => {
    setSettings((previous) => ({ ...previous, readAloud: on }));
  }, []);

  const clear = useCallback(() => {
    setEvents([]);
  }, []);

  return { ready, events, settings, append, setReadAloud, clear };
}
