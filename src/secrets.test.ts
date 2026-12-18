import { readdirSync, readFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL(".", import.meta.url));
const SERVER_DIR = resolve(SRC, "lib", "server") + sep;
const THIS_FILE = fileURLToPath(import.meta.url);

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

// The names are built from parts so that this file does not hold them as text.
const KEY_NAME = ["OPENROUTER", "API", "KEY"].join("_");
const PUBLIC_NAME = ["NEXT", "PUBLIC", "OPENROUTER"].join("_");

describe("secrets", () => {
  it("keeps the key name inside src/lib/server/", () => {
    const files = filesUnder(SRC).filter(
      (path) =>
        /\.tsx?$/.test(path) &&
        !resolve(path).startsWith(SERVER_DIR) &&
        resolve(path) !== THIS_FILE,
    );
    expect(files.length).toBeGreaterThan(0);
    const offenders = files.filter((path) => readFileSync(path, "utf8").includes(KEY_NAME));
    expect(offenders).toEqual([]);
  });

  it("has no NEXT_PUBLIC_ variable for OpenRouter anywhere under src/", () => {
    const files = filesUnder(SRC).filter((path) => resolve(path) !== THIS_FILE);
    const offenders = files.filter((path) => {
      // favicon.ico and other binary files cannot hold the text as UTF-8.
      return readFileSync(path, "utf8").includes(PUBLIC_NAME);
    });
    expect(offenders).toEqual([]);
  });
});
