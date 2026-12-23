#!/usr/bin/env node
/**
 * Migration guard for CI.
 *
 * Prisma migrations run against the shared production database. A new migration
 * that drops tables/columns or deletes rows can destroy data, so any migration
 * with destructive SQL must be listed in `reviewed-destructive-migrations.json`
 * with a reason. Existing reviewed migrations are grandfathered; a new one fails
 * the build until someone reviews it and adds it to the list.
 *
 * Usage: node scripts/security/check-migrations.mjs
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, "../../apps/api/prisma/migrations");
const reviewed = JSON.parse(
  readFileSync(join(here, "reviewed-destructive-migrations.json"), "utf8"),
);
const reviewedNames = new Map(reviewed.migrations.map((m) => [m.name, m.reason]));

const DESTRUCTIVE = /\b(DROP\s+(TABLE|COLUMN|SCHEMA|DATABASE)|TRUNCATE|DELETE\s+FROM)\b/i;

const folders = readdirSync(migrationsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

const problems = [];
let destructiveCount = 0;

for (const name of folders) {
  const sqlPath = join(migrationsDir, name, "migration.sql");
  if (!existsSync(sqlPath)) continue;
  const sql = readFileSync(sqlPath, "utf8");
  if (!DESTRUCTIVE.test(sql)) continue;
  destructiveCount++;
  if (!reviewedNames.has(name)) {
    problems.push(`${name}: contains destructive SQL and is not in reviewed-destructive-migrations.json`);
  }
}

// Stale allowlist entries (folder removed or renamed) are also an error, so the
// list stays an accurate record of reviewed exceptions.
for (const name of reviewedNames.keys()) {
  if (!folders.includes(name)) problems.push(`${name}: listed as reviewed but folder does not exist`);
}

if (problems.length > 0) {
  console.error("Migration guard failed:\n  - " + problems.join("\n  - "));
  process.exit(1);
}
console.log(
  `Migration guard passed: ${folders.length} migrations, ${destructiveCount} reviewed destructive exception(s).`,
);
