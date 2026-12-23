import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail,
  type User,
} from "firebase/auth";
import { type FirebaseError } from "firebase/app";
import { auth, googleProvider } from "./firebase";
import { bootstrapAccount, fetchAccountMe } from "./api";
import type { AccountDto, SessionUserDto } from "@mea/shared";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "";

/** The signed-in user as the app sees it. Derived from the server session, so it
 *  survives a page refresh even though Firebase itself is in-memory only. */
export type SessionUser = SessionUserDto;

/** Exchange a Firebase ID token for the httpOnly session cookie. */
async function exchangeSession(u: User): Promise<SessionUser | null> {
  const idToken = await u.getIdToken();
  const res = await fetch(`${BASE}/api/auth/session`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return null;
  return (await res.json()) as SessionUser;
}

/** Restore the signed-in user from the session cookie (used after a refresh). */
async function fetchSession(): Promise<SessionUser | null> {
  try {
    const res = await fetch(`${BASE}/api/auth/session`, { credentials: "include" });
    if (!res.ok) return null;
    return (await res.json()) as SessionUser;
  } catch {
    return null;
  }
}

/** Map a Firebase auth error code to a human-readable message. Keeps sign-in /
 *  sign-up feedback clear instead of surfacing raw Firebase strings. */
export function authErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as FirebaseError).code;
    switch (code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
      case "auth/invalid-email":
        return "Incorrect email or password.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a moment and try again.";
      case "auth/user-disabled":
        return "This account has been disabled.";
      case "auth/email-already-in-use":
        return "An account with this email already exists.";
      case "auth/account-exists-with-different-credential":
        // A password-account user clicked "Continue with Google": Firebase blocks
        // it and throws this. Tell them to use the method they registered with.
        return "This account was created with email & password. Please sign in with your email and password.";
      case "auth/weak-password":
        return "Password is too weak (use at least 6 characters).";
      case "auth/expired-action-code":
      case "auth/invalid-action-code":
        return "This reset link is invalid or has expired. Please request a new one.";
      default:
        return (err as FirebaseError).message ?? "Something went wrong. Please try again.";
    }
  }
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  /** The self-service Account (buyer/manufacturer), or null if the user has
   *  signed in but not yet completed invite-based sign-up. */
  account: AccountDto | null;
  /** True while we resolve whether the signed-in user has an Account. */
  accountLoading: boolean;
  /** Error from resolving the signed-in user's Account (excluding the expected
   *  "no account yet" state). Surfaced by the sign-in UI so a failed sign-in is
   *  visible instead of silently bouncing the user back to /login. */
  accountError: string | null;
  signIn: () => Promise<void>;
  /** Sign in with email + password (existing accounts). */
  signInWithEmail: (email: string, password: string) => Promise<void>;
  /** Register a new account with email + password and send a verification email. */
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  /** Complete sign-up: create/fetch the Account from an invite token. */
  bootstrap: (inviteToken?: string, acceptPrivacy?: boolean) => Promise<AccountDto>;
  logout: () => Promise<void>;
  /** Send a Firebase password-reset email (self-service "forgot password"). */
  resetPassword: (email: string) => Promise<void>;
  /** Check a password-reset code from the emailed link is still valid. */
  verifyResetCode: (code: string) => Promise<string>;
  /** Finish a password reset using the code from the emailed link. */
  confirmResetPassword: (code: string, newPassword: string) => Promise<void>;
  /** Re-authenticate the current email/password user (required before sensitive changes). */
  reauthenticate: (password: string) => Promise<void>;
  /** Change the signed-in user's password (re-auth required). */
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  /** Change the signed-in user's email (re-auth required; sends verification). */
  changeEmail: (currentPassword: string, newEmail: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<AccountDto | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      // A Firebase user is present only right after an interactive sign-in. On a
      // page refresh (in-memory persistence) there is none, so restore the session
      // from the httpOnly cookie instead.
      const next = u ? await exchangeSession(u).catch(() => null) : await fetchSession();
      if (cancelled) return;
      // Set accountLoading in the SAME update as `user` so there is no render
      // where user is set but accountLoading is still false (which would let
      // RequireRole fall through to `!account → /signup` on a page refresh).
      setAccountLoading(!!next);
      setUser(next);
      setLoading(false);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  /** Start the cookie session for a Firebase user and reflect it in state. */
  const establishSession = async (u: User) => {
    const s = await exchangeSession(u);
    if (!s) throw new Error("Could not start your session. Please try again.");
    setAccountLoading(true);
    setUser(s);
  };

  // Resolve the self-service Account whenever the Firebase user changes.
  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setAccount(null);
      setAccountError(null);
      return;
    }
    setAccountLoading(true);
    setAccountError(null);
    (async () => {
      try {
        const me = await fetchAccountMe();
        if (!cancelled) setAccount(me);
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : "Failed to load account";
          setAccount(null);
          // "Account not found" is the expected state for a signed-in user who
          // has not yet completed invite-based sign-up — the Login UI handles it
          // with an invite prompt. Any other failure (e.g. the server rejecting
          // the token) is a real error we want to surface, not swallow.
          setAccountError(/account not found/i.test(msg) ? null : msg);
        }
      } finally {
        if (!cancelled) setAccountLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const signIn = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await establishSession(cred.user);
  };

  const signInWithEmail = async (email: string, password: string) => {
    // Firebase does NOT trim passwords, so stray leading/trailing whitespace
    // (mobile keyboards, copy-paste, password managers) gets baked into the
    // stored credential and makes an otherwise-correct login fail with
    // auth/invalid-credential. Trim email + password on both create and sign-in
    // so the stored and entered values are byte-identical regardless of entry.
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password.trim());
    await establishSession(cred.user);
  };

  const signUpWithEmail = async (email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password.trim());
    await establishSession(cred.user);
    // Fire-and-forget: nudge verification. The account can still be created
    // immediately; the backend no longer blocks on email_verified.
    if (cred.user) {
      try {
        await sendEmailVerification(cred.user);
      } catch {
        /* non-fatal — user can resend later from the dashboard */
      }
    }
  };

  const bootstrap = async (inviteToken?: string, acceptPrivacy?: boolean) => {
    const created = await bootstrapAccount(inviteToken, acceptPrivacy);
    setAccount(created);
    return created;
  };

  const logout = async () => {
    setAccount(null);
    // Revoke the server session first so the cookie cannot restore it on reload.
    try {
      await fetch(`${BASE}/api/auth/session`, { method: "DELETE", credentials: "include" });
    } catch {
      /* best-effort: the cookie still expires in 14 days if the network fails */
    }
    setUser(null);
    await signOut(auth);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email, {
      // handleCodeInApp:true makes Firebase redirect back to our page WITH the
      // oobCode in the query string, so ResetPassword.tsx can complete it.
      url: `${window.location.origin}/reset-password`,
      handleCodeInApp: true,
    });
  };

  const verifyResetCode = async (code: string) => {
    return verifyPasswordResetCode(auth, code);
  };

  const confirmResetPassword = async (code: string, newPassword: string) => {
    await confirmPasswordReset(auth, code, newPassword);
  };

  const reauthenticate = async (password: string) => {
    const email = user?.email;
    if (!email) throw new Error("You must be signed in with email and password.");
    const live = auth.currentUser;
    if (live?.email === email) {
      await reauthenticateWithCredential(live, EmailAuthProvider.credential(email, password));
      return;
    }
    // After a page refresh there is no in-memory Firebase user: verify the password
    // by signing in again, then rebind the session cookie to that fresh sign-in.
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await establishSession(cred.user);
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    await reauthenticate(currentPassword);
    const u = auth.currentUser;
    if (!u) throw new Error("You must be signed in.");
    await updatePassword(u, newPassword);
  };

  const changeEmail = async (currentPassword: string, newEmail: string) => {
    await reauthenticate(currentPassword);
    const u = auth.currentUser;
    if (!u) throw new Error("You must be signed in.");
    await verifyBeforeUpdateEmail(u, newEmail);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, account, accountLoading, accountError, signIn, signInWithEmail, signUpWithEmail, bootstrap, logout, resetPassword, verifyResetCode, confirmResetPassword, reauthenticate, changePassword, changeEmail }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
