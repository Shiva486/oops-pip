import "server-only";

import OpenAI from "openai";

// D5: 3000 ms timeout and no retries. D17: the model id comes only from the
// environment. The key and the model are read from process.env on each call
// (so a missing or renamed .env.local is noticed after a restart), but the
// client itself is created once.
const BASE_URL = "https://openrouter.ai/api/v1";
const TIMEOUT_MS = 3000;

let cached: { client: OpenAI; model: string } | null = null;

// Returns null if the key or the model is missing or empty.
export function getLlm(): { client: OpenAI; model: string } | null {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_MODEL?.trim();
  if (!apiKey || !model) return null;

  if (cached === null || cached.model !== model) {
    cached = {
      client: new OpenAI({ apiKey, baseURL: BASE_URL, timeout: TIMEOUT_MS, maxRetries: 0 }),
      model,
    };
  }
  return cached;
}

export const MAX_LLM_CALLS = 200;

let callsTaken = 0;

// Counts calls in a module variable. Returns false once 200 have been taken.
export function takeBudget(): boolean {
  if (callsTaken >= MAX_LLM_CALLS) return false;
  callsTaken += 1;
  return true;
}
