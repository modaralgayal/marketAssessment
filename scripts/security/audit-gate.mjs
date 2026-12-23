#!/usr/bin/env node
/**
 * Dependency audit gate for CI.
 *
 * Fails the build on any HIGH or CRITICAL advisory in production dependencies,
 * unless the affected package is listed in `audit-allowlist.json` with a reason.
 * Allowlisted findings are still printed so they stay visible.
 *
 * Usage: node scripts/security/audit-gate.mjs
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const allow = JSON.parse(
  readFileSync(new URL("./audit-allowlist.json", import.meta.url), "utf8"),
);
const allowed = new Map(allow.packages.map((p) => [p.name, p.reason]));

let raw;
try {
  raw = execSync("npm audit --omit=dev --json", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
} catch (err) {
  // npm exits non-zero whenever it finds vulnerabilities; the JSON is on stdout.
  raw = err.stdout;
}

const report = JSON.parse(raw);
const vulns = Object.values(report.vulnerabilities ?? {});
const serious = vulns.filter((v) => v.severity === "high" || v.severity === "critical");

const blocking = serious.filter((v) => !allowed.has(v.name));
const accepted = serious.filter((v) => allowed.has(v.name));

for (const v of accepted) {
  console.log(`[accepted] ${v.severity} ${v.name}: ${allowed.get(v.name)}`);
}
for (const v of blocking) {
  console.error(`[BLOCKING] ${v.severity} ${v.name} (range ${v.range})`);
}

if (blocking.length > 0) {
  console.error(`\n${blocking.length} high/critical production vulnerabilit(y/ies) not allowlisted.`);
  process.exit(1);
}
console.log(`Audit gate passed (${accepted.length} accepted exception(s)).`);
