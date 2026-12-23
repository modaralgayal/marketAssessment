import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { resolve } from "node:path";

/**
 * Static guard: the web app must not inject HTML or evaluate strings. These APIs
 * turn untrusted content (submissions, catalogues, messages) into an XSS vector.
 * Any future use must be reviewed and added to `ALLOWED` with a reason.
 */

// Vitest for this workspace runs with apps/web as the working directory.
const SRC = resolve(process.cwd(), "src");
const FORBIDDEN = [
  /dangerouslySetInnerHTML/,
  /\.innerHTML\s*=/,
  /\beval\s*\(/,
  /new\s+Function\s*\(/,
  /document\.write\s*\(/,
];

// Reviewed exceptions: "relative/path::pattern-source" with a reason.
const ALLOWED = new Set<string>([
  // Marketing article bodies are rendered from the generated, team-authored
  // content JSON (CLAUDE.md §9), never from user input. Review before changing.
  "features/marketing/sections.tsx::dangerouslySetInnerHTML",
]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

describe("web source scan", () => {
  it("contains no HTML-injection or eval sinks", () => {
    const offenders: string[] = [];
    for (const file of walk(SRC)) {
      const rel = relative(SRC, file).replace(/\\/g, "/");
      const text = readFileSync(file, "utf8");
      for (const pattern of FORBIDDEN) {
        if (pattern.test(text) && !ALLOWED.has(`${rel}::${pattern.source}`)) {
          offenders.push(`${rel} matches ${pattern}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
