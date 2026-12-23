import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import express from "express";

// Session-cookie and security-middleware regression tests. The Firebase Admin
// SDK is stubbed; every cookie/token value below is a fixture.
const SESSION_TOKEN = "session-cookie-fixture";
const ID_TOKEN = "id-token-fixture";
const TEST_UID = "session-test-uid";
const TEST_EMAIL = "session-test@example.com";

vi.mock("../lib/firebaseAdmin.js", () => ({
  verifyIdToken: vi.fn(async (token: string) => {
    if (token === ID_TOKEN) return { uid: TEST_UID, email: TEST_EMAIL, email_verified: true };
    throw new Error("invalid token");
  }),
  createSessionCookie: vi.fn(async () => SESSION_TOKEN),
  verifySessionCookie: vi.fn(async (token: string) => {
    if (token === SESSION_TOKEN) return { uid: TEST_UID, email: TEST_EMAIL, email_verified: true };
    throw new Error("invalid session cookie");
  }),
  adminAuth: vi.fn(),
}));

import { app } from "../index.js";
import { createGlobalLimiter } from "../middleware/security.js";

const WEB_ORIGIN = "http://localhost:5173";

describe("session cookie endpoints", () => {
  it("GET /api/auth/session returns 401 with no cookie", async () => {
    const res = await request(app).get("/api/auth/session");
    expect(res.status).toBe(401);
  });

  it("POST /api/auth/session rejects a body without an idToken", async () => {
    const res = await request(app).post("/api/auth/session").set("Origin", WEB_ORIGIN).send({});
    expect(res.status).toBe(400);
  });

  it("POST /api/auth/session returns 401 for an invalid ID token", async () => {
    const res = await request(app)
      .post("/api/auth/session")
      .set("Origin", WEB_ORIGIN)
      .send({ idToken: "bogus" });
    expect(res.status).toBe(401);
  });

  it("POST /api/auth/session sets an httpOnly, SameSite session cookie and never returns the token", async () => {
    const res = await request(app)
      .post("/api/auth/session")
      .set("Origin", WEB_ORIGIN)
      .send({ idToken: ID_TOKEN });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ email: TEST_EMAIL, emailVerified: true, signInProvider: null });

    const setCookie = ([] as string[]).concat(res.headers["set-cookie"] ?? []).join(";");
    expect(setCookie).toMatch(/mea_session=session-cookie-fixture/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i); // dev (non-production) attributes
    expect(JSON.stringify(res.body)).not.toContain(ID_TOKEN);
  });

  it("GET /api/auth/session restores the user from the cookie", async () => {
    const res = await request(app)
      .get("/api/auth/session")
      .set("Cookie", `mea_session=${SESSION_TOKEN}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(TEST_EMAIL);
  });

  it("DELETE /api/auth/session clears the cookie", async () => {
    const res = await request(app)
      .delete("/api/auth/session")
      .set("Origin", WEB_ORIGIN)
      .set("Cookie", `mea_session=${SESSION_TOKEN}`);
    expect(res.status).toBeLessThan(300);
    const setCookie = ([] as string[]).concat(res.headers["set-cookie"] ?? []).join(";");
    expect(setCookie).toMatch(/mea_session=;|Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  });
});

describe("protected routes without a session", () => {
  it("returns 401 for an admin route with no cookie", async () => {
    const res = await request(app).get("/api/admin/me");
    expect(res.status).toBe(401);
  });

  it("returns 401 for a self-service route with no cookie", async () => {
    const res = await request(app).get("/api/accounts/me");
    expect(res.status).toBe(401);
  });
});

describe("origin guard on writes", () => {
  it("rejects a cookie-bearing write from a foreign origin", async () => {
    const res = await request(app)
      .post("/api/invites")
      .set("Origin", "https://evil.example")
      .set("Cookie", `mea_session=${SESSION_TOKEN}`)
      .send({ purpose: "ACCOUNT" });
    expect(res.status).toBe(403);
  });

  it("rejects a cookie-bearing write that carries no Origin header", async () => {
    const res = await request(app)
      .post("/api/invites")
      .set("Cookie", `mea_session=${SESSION_TOKEN}`)
      .send({ purpose: "ACCOUNT" });
    expect(res.status).toBe(403);
  });
});

describe("response hardening", () => {
  it("marks API responses as no-store", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["cache-control"]).toMatch(/no-store/);
  });
});

describe("global rate limiter", () => {
  it("returns 429 once the per-IP budget is exhausted", async () => {
    const small = express();
    small.use("/api", createGlobalLimiter(2, { enabled: true }));
    small.get("/api/ping", (_req, res) => res.json({ ok: true }));

    expect((await request(small).get("/api/ping")).status).toBe(200);
    expect((await request(small).get("/api/ping")).status).toBe(200);
    expect((await request(small).get("/api/ping")).status).toBe(429);
  });

  it("does not count the health check", async () => {
    const small = express();
    small.use("/api", createGlobalLimiter(1, { enabled: true }));
    small.get("/api/health", (_req, res) => res.json({ status: "ok" }));
    for (let i = 0; i < 3; i++) {
      expect((await request(small).get("/api/health")).status).toBe(200);
    }
  });
});
