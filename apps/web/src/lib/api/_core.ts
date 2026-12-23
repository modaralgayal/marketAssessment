// Re-export shared types so feature components can import DTOs / input types
// from this module instead of reaching into @mea/shared directly.
export type {
  AccountDto,
  AccountRole,
  ManufacturerProfileDto,
  ManufacturerProfileInput,
  ManufacturerFileInfo,
  BuyerProfileDto,
  BuyerProfileInput,
  OpportunityCardDto,
  OpportunityCardInput,
  OpportunityStatus,
  OpportunityRef,
  MarketCardDto,
  EngagementRowDto,
  SourcingInquiryDto,
  SourcingInquiryInput,
  SourcingInquiryStatus,
  OpportunityInteractionStatus,
  MatchSuggestionDto,
  MatchSuggestionStatus,
  AccessRequestDto,
  AccountListDto,
  PrivacyPolicyVersionDto,
  ConversationDto,
  MessageDto,
} from "@mea/shared";

export const BASE = import.meta.env.VITE_API_BASE_URL ?? "";

// ── Auth header + global session-expiry handling ──────────────────────────

// Fired once when an authenticated request returns 401 (session expired or
// revoked), so the app can sign the user out app-wide.
let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
  unauthorizedHandler = fn;
}

/**
 * Like `fetch`, but sends the httpOnly session cookie (`credentials: "include"`).
 * The browser never holds an app token in JS: identity is carried by the cookie
 * set at POST /api/auth/session. A 401 on a request made while the app believed
 * it was signed in is treated as a session expiry.
 */
export async function authedFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(input, { ...init, credentials: "include" });
  if (res.status === 401) unauthorizedHandler?.();
  return res;
}
