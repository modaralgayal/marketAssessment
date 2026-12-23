import { describe, it, expect } from "vitest";
import { resolveDatabaseUrl } from "./databaseUrl";

const REMOTE = "postgresql://user:pw@db.example.com:5432/mea";

describe("resolveDatabaseUrl", () => {
  it("adds sslmode=require for a remote host in production", () => {
    const out = resolveDatabaseUrl(REMOTE, "production");
    expect(new URL(out).searchParams.get("sslmode")).toBe("require");
    expect(new URL(out).searchParams.get("uselibpqcompat")).toBe("true");
  });

  it("keeps an explicit verify-full setting in production", () => {
    const raw = `${REMOTE}?sslmode=verify-full`;
    expect(resolveDatabaseUrl(raw, "production")).toBe(raw);
  });

  it("rejects sslmode=disable for a remote host in production", () => {
    expect(() => resolveDatabaseUrl(`${REMOTE}?sslmode=disable`, "production")).toThrow(/not allowed/);
  });

  it("rejects sslmode=prefer for a remote host in production", () => {
    expect(() => resolveDatabaseUrl(`${REMOTE}?sslmode=prefer`, "production")).toThrow(/not allowed/);
  });

  it("leaves a localhost URL untouched in production", () => {
    const raw = "postgresql://postgres:postgres@localhost:5433/mea";
    expect(resolveDatabaseUrl(raw, "production")).toBe(raw);
  });

  it("leaves remote URLs untouched outside production (dev Supabase)", () => {
    const raw = `${REMOTE}?sslmode=disable`;
    expect(resolveDatabaseUrl(raw, "development")).toBe(raw);
  });

  it("rejects a malformed URL", () => {
    expect(() => resolveDatabaseUrl("not a url", "production")).toThrow(/not a valid URL/);
  });
});
