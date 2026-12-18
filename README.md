# Oops, Pip!

A grade 1–2 math game in which the child checks the work of Pip, a small robot learning math: Pip answers, the child taps **Yes!** or **Oops!**, and then fixes Pip's mistake with a dot visual that shows the strategy step by step.
Each lesson pairs one strategy (Make ten, Take away) with the mistakes Pip makes, and all correctness comes from pure functions, so the app is fully playable with the LLM off.

## Run it

Node 24 and npm 11 are what it was built with.

```powershell
npm install
```

Create `.env.local` in the project root (it is git-ignored):

```
OPENROUTER_API_KEY=...
OPENROUTER_MODEL=google/gemini-2.5-flash-lite
```

The key is optional. Without it, Pip uses the shipped line pack and the fixed fallback lines.

```powershell
npm run dev
```

Then open <http://localhost:3000>. Other commands: `npm test` (unit tests), `npm run build`.

## URL flags

Flags are read only on the Play page, so open a Play URL directly, for example `/play/L2?seed=42&debug=1`.

| Flag | Effect |
|---|---|
| `?seed=42` | Seeds the round plan, so a session can be repeated exactly. |
| `?debug=1` | Shows the debug panel: seed, round plan, mistake weights and the source of Pip's line. |
| `?llm=off` | Never calls `/api/line`. Lines come from the pack, the cache or the fixed fallbacks. |
| `?pack=off` | Ignores the shipped line pack, so lines come from the cache, the model or the fallbacks. |

## Scripts

| Script | What it does |
|---|---|
| `npm run gen:lines` | Offline. Asks the model for Pip's lines, validates each one and writes the gaps into `src/data/lines.json`. Needs `.env.local`. |
| `npm run eval:lines` | Offline, no network. Runs every validator over `src/data/lines.json` and prints the pass rate. |

## Design documents

The design, decisions and build plan are in [`docs/`](docs/). Start with [`docs/00-verdict-and-decisions.md`](docs/00-verdict-and-decisions.md). The build log is [`docs/09-build-log.md`](docs/09-build-log.md).
