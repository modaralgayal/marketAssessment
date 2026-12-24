/**
 * Per-viewer draft storage for the public assessment form.
 *
 * Only the unsent text answers are kept (File objects cannot be serialised, so
 * catalogue files must be re-attached). Keyed by invite token so each invite has
 * its own draft. Every access is wrapped: storage can be unavailable (private
 * windows, blocked site data) and the form must still work without it.
 */
export type FormDraft = {
  values: Record<string, unknown>;
  consent: boolean;
  catalogueMode: "file" | "link";
  linkUrl: string;
  savedAt: string;
};

const PREFIX = "mea-assessment-draft:";

const keyFor = (inviteToken: string) => `${PREFIX}${inviteToken}`;

export function loadDraft(inviteToken: string): FormDraft | null {
  if (!inviteToken) return null;
  try {
    const raw = window.localStorage.getItem(keyFor(inviteToken));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FormDraft>;
    if (!parsed || typeof parsed !== "object" || typeof parsed.values !== "object") return null;
    return {
      values: parsed.values ?? {},
      consent: Boolean(parsed.consent),
      catalogueMode: parsed.catalogueMode === "link" ? "link" : "file",
      linkUrl: typeof parsed.linkUrl === "string" ? parsed.linkUrl : "",
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : "",
    };
  } catch {
    return null;
  }
}

/** Returns the ISO timestamp written, or null when nothing was stored. */
export function saveDraft(inviteToken: string, draft: Omit<FormDraft, "savedAt">): string | null {
  if (!inviteToken) return null;
  const savedAt = new Date().toISOString();
  try {
    window.localStorage.setItem(keyFor(inviteToken), JSON.stringify({ ...draft, savedAt }));
    return savedAt;
  } catch {
    // Quota exceeded or storage blocked: drafting silently degrades to in-memory only.
    return null;
  }
}

export function clearDraft(inviteToken: string): void {
  if (!inviteToken) return;
  try {
    window.localStorage.removeItem(keyFor(inviteToken));
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}
