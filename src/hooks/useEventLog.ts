import { useCallback, useEffect, useState } from "react";

import type { GameEvent, NewEvent } from "@/lib/engine/events";

export interface Settings {
  readAloud: boolean;
}

export interface EventLog {
  ready: boolean;              // false until the log has been set up in an effect
  events: GameEvent[];
  settings: Settings;
  append: (event: NewEvent) => void;   // adds t, updates state
  setReadAloud: (on: boolean) => void;
  clear: () => void;                   // erases events, keeps settings
}

// H4: the log lives in memory only. Nothing is saved; storage comes in H6.
export function useEventLog(): EventLog {
  const [ready, setReady] = useState(false);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [settings, setSettings] = useState<Settings>({ readAloud: true });

  // Turned on in an effect, never during render, so the server-rendered page and
  // the first client render match.
  useEffect(() => {
    setReady(true);
  }, []);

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
