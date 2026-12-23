import { Router } from "express";
import { createSessionSchema, type SessionUserDto } from "@mea/shared";
import {
  verifyIdToken,
  createSessionCookie,
} from "../lib/firebaseAdmin.js";
import {
  SESSION_MAX_AGE_MS,
  clearSessionCookie,
  resolveFirebaseUser,
  setSessionCookie,
} from "../lib/session.js";
import { recordAudit } from "../lib/audit.js";

export const sessionRouter = Router();

/** The only identity fields the browser receives: no uid, no tokens. */
function sessionDto(decoded: {
  email?: string;
  email_verified?: boolean;
  firebase?: { sign_in_provider?: string };
}): SessionUserDto {
  return {
    email: decoded.email ?? "",
    emailVerified: decoded.email_verified === true,
    signInProvider: decoded.firebase?.sign_in_provider ?? null,
  };
}

/**
 * Start a session: verify the Firebase ID token, then set the httpOnly session
 * cookie. The token itself is never stored by the browser.
 */
sessionRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createSessionSchema.safeParse(req.body ?? {});
    if (!parsed.success) return res.status(400).json({ error: "Invalid request" });

    let decoded;
    try {
      decoded = await verifyIdToken(parsed.data.idToken);
    } catch {
      await recordAudit({ action: "SIGN_IN_FAILED", actor: null, detail: {} });
      return res.status(401).json({ error: "Invalid or expired sign-in" });
    }

    const cookie = await createSessionCookie(parsed.data.idToken, SESSION_MAX_AGE_MS);
    setSessionCookie(res, cookie);
    await recordAudit({ action: "SIGN_IN", actor: decoded.uid, detail: {} });

    const body: SessionUserDto = sessionDto(decoded);
    return res.json(body);
  } catch (err) {
    next(err);
  }
});

/** Restore identity on page load. 401 when there is no valid session. */
sessionRouter.get("/", async (req, res, next) => {
  try {
    const decoded = await resolveFirebaseUser(req);
    if (!decoded) return res.status(401).json({ error: "Not signed in" });
    const body: SessionUserDto = sessionDto(decoded);
    return res.json(body);
  } catch (err) {
    next(err);
  }
});

/** Sign out: clear the cookie. */
sessionRouter.delete("/", async (req, res, next) => {
  try {
    const decoded = await resolveFirebaseUser(req);
    clearSessionCookie(res);
    if (decoded) await recordAudit({ action: "SIGN_OUT", actor: decoded.uid, detail: {} });
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
