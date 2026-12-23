import type { Request, Response, NextFunction } from "express";
import { resolveFirebaseUser } from "../lib/session.js";
import { adminEmails } from "../env.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      admin?: { uid: string; email: string };
    }
  }
}

/**
 * Resolves the session cookie to a Firebase identity and checks the email
 * against the ADMIN_EMAILS allowlist. Authentication (who you are) is handled by
 * Firebase; authorization (admin or not) is the allowlist check.
 */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const decoded = await resolveFirebaseUser(req);
  if (!decoded) {
    return res.status(401).json({ error: "Not signed in" });
  }
  if (!decoded.email_verified) {
    return res.status(403).json({ error: "Email address is not verified." });
  }
  const email = decoded.email?.toLowerCase();
  if (!email || !adminEmails.has(email)) {
    return res.status(403).json({ error: "Not authorized" });
  }
  req.admin = { uid: decoded.uid, email };
  next();
}
