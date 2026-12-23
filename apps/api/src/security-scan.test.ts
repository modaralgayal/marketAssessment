import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Static guard: the API must never run raw SQL built from strings. All queries
 * go through Prisma's parameterised client. `$queryRawUnsafe` / `$executeRawUnsafe`
 * (and string concatenation into `$queryRawUnsafe`) are rejected in source.
 */

const SRC = fileURLToPath(new URL(".", import.meta.url));
const FORBIDDEN = [/\$queryRawUnsafe/, /\$executeRawUnsafe/];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name) ? [full] : [];
  });
}

describe("API source scan", () => {
  it("contains no unsafe raw-SQL calls", () => {
    const offenders: string[] = [];
    for (const file of walk(SRC)) {
      const text = readFileSync(file, "utf8");
      for (const pattern of FORBIDDEN) {
        if (pattern.test(text)) offenders.push(`${relative(SRC, file)} matches ${pattern}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
