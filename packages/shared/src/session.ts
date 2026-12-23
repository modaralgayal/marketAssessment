import { z } from "zod";

/** POST /api/auth/session — exchange a fresh Firebase ID token for a session cookie. */
export const createSessionSchema = z.object({
  idToken: z.string().min(1).max(8192),
});
export type CreateSessionInput = z.infer<typeof createSessionSchema>;

/** What the browser may know about its session (no uid, no tokens). */
export interface SessionUserDto {
  email: string;
  emailVerified: boolean;
  /** Firebase sign-in provider for this session, e.g. "password" or "google.com". */
  signInProvider: string | null;
}
