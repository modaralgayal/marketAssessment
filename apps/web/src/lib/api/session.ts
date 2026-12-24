import type { SessionUserDto } from "@mea/shared";
import { BASE } from "./_core";

/*
 * Session endpoints. These are not wrapped in `authedFetch`: a 401 here means
 * "not signed in" (a normal answer during bootstrap), not "session expired", so
 * they must not trigger the global sign-out handler.
 */

/** Exchange a Firebase ID token for the httpOnly session cookie. */
export async function exchangeSessionToken(idToken: string): Promise<SessionUserDto | null> {
  const res = await fetch(`${BASE}/api/auth/session`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return null;
  return (await res.json()) as SessionUserDto;
}

/** Restore the signed-in user from the session cookie (used after a refresh). */
export async function fetchSessionUser(): Promise<SessionUserDto | null> {
  try {
    const res = await fetch(`${BASE}/api/auth/session`, { credentials: "include" });
    if (!res.ok) return null;
    return (await res.json()) as SessionUserDto;
  } catch {
    return null;
  }
}

/** Revoke the server session so the cookie cannot restore it on reload. */
export async function endSession(): Promise<void> {
  await fetch(`${BASE}/api/auth/session`, { method: "DELETE", credentials: "include" });
}

/** Whether the current session belongs to an admin. Any failure reads as "no". */
export async function checkAdminAccess(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE}/api/admin/me`, { credentials: "include" });
    return res.ok;
  } catch {
    return false;
  }
}
