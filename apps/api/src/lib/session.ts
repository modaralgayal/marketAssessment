import type { Request, Response } from "express";
import type { DecodedIdToken } from "firebase-admin/auth";
import { env } from "../env.js";
import { verifySessionCookie } from "./firebaseAdmin.js";

/**
 * Server-side session for the web app.
 *
 * Sign-in happens in Firebase on the client; the client then exchanges a fresh
 * Firebase ID token for a Firebase *session cookie* (POST /api/auth/session).
 * That cookie is stored by the browser as httpOnly, so JavaScript — and therefore
 * any XSS — can never read it. Every API call sends it with `credentials: 'include'`.
 *
 * Attributes:
 *  - httpOnly                       always
 *  - Secure + SameSite=None          production (web and API are on different sites)
 *  - SameSite=Lax                   development (localhost web and API are same-site)
 *  - lifetime 14 days               Firebase's maximum session-cookie lifetime
 */

export const SESSION_COOKIE_NAME = "mea_session";
export const SESSION_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  const production = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? ("none" as const) : ("lax" as const),
    path: "/",
  };
}

/** Read one cookie value from the raw Cookie header (no parser dependency). */
export function getSessionCookie(req: Request): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== SESSION_COOKIE_NAME) continue;
    const raw = part.slice(eq + 1).trim();
    try {
      return decodeURIComponent(raw) || undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function hasSessionCookie(req: Request): boolean {
  return getSessionCookie(req) !== undefined;
}

export function setSessionCookie(res: Response, sessionCookie: string): void {
  res.cookie(SESSION_COOKIE_NAME, sessionCookie, {
    ...cookieOptions(),
    maxAge: SESSION_MAX_AGE_MS,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
}

/**
 * Resolve the Firebase identity behind the request's session cookie, or null when
 * there is no valid session. Revocation is checked, so a revoked session fails.
 */
export async function resolveFirebaseUser(req: Request): Promise<DecodedIdToken | null> {
  const cookie = getSessionCookie(req);
  if (!cookie) return null;
  try {
    return await verifySessionCookie(cookie);
  } catch {
    return null;
  }
}
