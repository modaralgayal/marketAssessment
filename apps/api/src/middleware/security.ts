import type { Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../env.js";
import { isOriginAllowed } from "../lib/corsOrigin.js";
import { hasSessionCookie } from "../lib/session.js";

/**
 * Transport + abuse controls applied to every API request.
 *
 *  - noStore:        every API response is `Cache-Control: no-store` so tokens,
 *                    personal data and error bodies are never cached by a browser
 *                    or an intermediary.
 *  - originGuard:    rejects state-changing requests (POST/PUT/PATCH/DELETE) whose
 *                    Origin is not the web app. Session cookies are sent cross-site
 *                    in production (SameSite=None), so this is the CSRF defence.
 *  - globalLimiter:  200 requests / 15 min / IP across /api (health checks excluded).
 *  - publicLimiter:  stricter per-route limits for unauthenticated endpoints.
 */

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Whether a write may originate from this Origin. Localhost is accepted only
 * outside production; production must list its web origin in WEB_ORIGIN.
 */
export function isWriteOriginAllowed(origin: string): boolean {
  if (env.NODE_ENV === "production") {
    const list = (env.WEB_ORIGIN ?? "")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);
    return list.includes(origin);
  }
  return isOriginAllowed(origin);
}

export function noStore(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("Cache-Control", "no-store");
  next();
}

export function originGuard(req: Request, res: Response, next: NextFunction) {
  if (!WRITE_METHODS.has(req.method)) return next();

  const origin = req.headers.origin;
  if (typeof origin === "string") {
    if (isWriteOriginAllowed(origin)) return next();
    return res.status(403).json({ error: "Cross-site request rejected" });
  }

  // No Origin header: non-browser clients (server-to-server, curl, tests) are
  // allowed, but a browser session cookie on an Origin-less write is refused —
  // real browsers always send Origin on cross-site writes.
  if (hasSessionCookie(req)) {
    return res.status(403).json({ error: "Cross-site request rejected" });
  }
  return next();
}

/**
 * Applied to every API route except the liveness probe. Disabled under
 * NODE_ENV=test so the suite's own request volume doesn't trip it; the limiter
 * itself is covered by routes/session.test.ts via `createGlobalLimiter`.
 */
export const globalLimiter = createGlobalLimiter(200, { enabled: env.NODE_ENV !== "test" });

export function createGlobalLimiter(limit: number, opts: { enabled?: boolean } = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: (req) => opts.enabled === false || req.originalUrl.split("?")[0] === "/api/health",
    message: { error: "Too many requests, please try again later." },
  });
}

/**
 * Stricter limiter for public, unauthenticated endpoints. Disabled under
 * NODE_ENV=test for the same reason as the global limiter.
 */
export function publicLimiter(limit: number, windowMinutes: number) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => env.NODE_ENV === "test",
    message: { error: "Too many requests from this IP, please try again later." },
  });
}
