import { describe, it, expect, beforeEach, vi } from "vitest";

/**
 * Test strategy — the browser never holds an app token.
 *
 * Identity travels in the httpOnly session cookie set by POST /api/auth/session.
 * The shared fetch core (`authedFetch`) therefore sends `credentials: "include"`
 * and NO `Authorization` header. These tests assert that contract against the
 * real API client functions, with only the global `fetch` stubbed.
 *
 * The base URL (`BASE`) is empty in tests, so calls hit relative `/api/...` paths.
 */

// ── fetch stubbing ──────────────────────────────────────────────────────────

interface StubOptions {
  ok?: boolean;
  status?: number;
  errorBody?: unknown;
}

function stubFetch(body: unknown, opts: StubOptions = {}) {
  const ok = opts.ok ?? true;
  const status = opts.status ?? (ok ? 200 : 400);
  const payload = opts.errorBody ?? body;
  const res = { ok, status, json: vi.fn().mockResolvedValue(payload) };
  (globalThis as unknown as { fetch: ReturnType<typeof vi.fn> }).fetch = vi.fn().mockResolvedValue(res);
  return res;
}

function lastCall() {
  const fetchMock = (globalThis as unknown as { fetch: ReturnType<typeof vi.fn> }).fetch;
  const calls = fetchMock.mock.calls;
  const [url, options] = calls[calls.length - 1] as [string, RequestInit?];
  return { url, options: options ?? {} };
}

function headersOf(options: RequestInit): Record<string, string> {
  return (options.headers as Record<string, string> | undefined) ?? {};
}

// Imported AFTER helpers are defined; `api` itself does not touch Firebase.
import * as api from "./api";

beforeEach(() => {
  vi.clearAllMocks();
});

// ── Session cookie contract ─────────────────────────────────────────────────

describe("session cookie contract", () => {
  it("admin GET sends the session cookie and no bearer token", async () => {
    stubFetch({ total: 0, items: [] });
    await api.fetchSubmissions();
    const { options } = lastCall();
    expect(options.credentials).toBe("include");
    expect(headersOf(options).Authorization).toBeUndefined();
  });

  it("admin POST / PATCH / DELETE all send the session cookie, never a bearer header", async () => {
    stubFetch({ id: "d1" } as never);
    await api.createDistributor({ name: "D", country: "SA", city: "R", attributes: {}, channels: [] } as never);
    expect(lastCall().options.credentials).toBe("include");
    expect(headersOf(lastCall().options).Authorization).toBeUndefined();

    stubFetch({});
    await api.deleteDistributor("d1");
    expect(lastCall().options.credentials).toBe("include");

    stubFetch({ id: "c1" } as never);
    await api.setCustomerCategory("c1", "OTHER");
    expect(lastCall().options.method).toBe("PATCH");
    expect(lastCall().options.credentials).toBe("include");
  });

  it("public endpoints also send credentials but never an Authorization header", async () => {
    stubFetch({ id: "r", emailSent: false });
    await api.requestReport({ subject: "s", message: "m", email: "a@b.co" });
    expect(headersOf(lastCall().options).Authorization).toBeUndefined();

    stubFetch({ valid: true });
    await api.validateInvite("tok");
    expect(lastCall().url).toContain("/api/invites/validate?token=tok");
    expect(headersOf(lastCall().options).Authorization).toBeUndefined();
  });

  it("a 401 on an API call notifies the unauthorized handler", async () => {
    const handler = vi.fn();
    api.setUnauthorizedHandler(handler);
    stubFetch({}, { ok: false, status: 401 });

    await expect(api.fetchSubmissions()).rejects.toThrow();
    expect(handler).toHaveBeenCalled();
  });
});

// ── Fetching (GET) functions ────────────────────────────────────────────────

describe("fetching (GET)", () => {
  it("fetchInvites returns items", async () => {
    stubFetch({
      items: [{ id: "i1", token: "t", email: null, status: "ACTIVE", purpose: "ONBOARDING", createdAt: "", usedAt: null, link: "https://x/i1" }],
    });
    const res = await api.fetchInvites();
    expect(res.items).toHaveLength(1);
    expect(lastCall().url).toContain("/api/invites");
    expect(lastCall().options.method ?? "GET").toBe("GET");
  });

  it("fetchSubmissions / fetchSubmission target their routes", async () => {
    stubFetch({ total: 1, items: [{ id: "s1" } as never] });
    expect((await api.fetchSubmissions()).total).toBe(1);
    expect(lastCall().url).toContain("/api/submissions");

    stubFetch({ id: "s42" });
    await api.fetchSubmission("s42");
    expect(lastCall().url).toContain("/api/submissions/s42");
  });

  it("fetchFileUrl and fetchCustomerFileUrl build their distinct paths", async () => {
    stubFetch({ url: "https://r2/x", originalName: "a.pdf" });
    await api.fetchFileUrl("f1");
    expect(lastCall().url).toContain("/api/files/f1/download");

    await api.fetchCustomerFileUrl("f2");
    expect(lastCall().url).toContain("/api/files/customer/f2/download");
  });

  it("fetchDistributors / fetchDistributor / fetchDataTierTemplate hit their routes", async () => {
    stubFetch([{ id: "d1" } as never]);
    expect(await api.fetchDistributors()).toHaveLength(1);

    stubFetch({ id: "d1" } as never);
    await api.fetchDistributor("d1");
    expect(lastCall().url).toContain("/api/distributors/d1");

    stubFetch({ tiers: [] });
    await api.fetchDataTierTemplate();
    expect(lastCall().url).toContain("/api/distributors/data-tier/template");
  });

  it("fetchMatches and fetchCustomer routes", async () => {
    stubFetch([{ id: "m1" } as never]);
    expect(await api.fetchMatches("s9")).toHaveLength(1);
    expect(lastCall().url).toContain("/api/submissions/s9/matches");

    stubFetch({ id: "c1" } as never);
    await api.fetchCustomer("c1");
    expect(lastCall().url).toContain("/api/customers/c1");

    stubFetch({ id: "c1" } as never);
    await api.fetchCustomerBySubmission("s1");
    expect(lastCall().url).toContain("/api/customers/from-submission/s1");
  });

  it("fetchCustomerBySubmission throws NO_CUSTOMER on 404", async () => {
    stubFetch({}, { ok: false, status: 404 });
    await expect(api.fetchCustomerBySubmission("s1")).rejects.toThrow("NO_CUSTOMER");
  });

  it("validateInvite parses a valid token", async () => {
    stubFetch({ valid: true, purpose: "ONBOARDING" });
    const res = await api.validateInvite("abc");
    expect(res.valid).toBe(true);
    expect(lastCall().url).toContain("/api/invites/validate?token=abc");
  });

  it("a non-ok GET response throws the documented error", async () => {
    stubFetch({}, { ok: false, status: 500 });
    await expect(api.fetchSubmissions()).rejects.toThrow("Failed to load submissions");
  });
});

// ── Posting (POST) functions ────────────────────────────────────────────────

describe("posting (POST)", () => {
  it("submitAssessment posts FormData to the public endpoint", async () => {
    stubFetch({ id: "new" });
    const file = new Blob(["x"]) as unknown as File;
    await api.submitAssessment({ a: 1 }, [file], "invite-token");
    const { url, options } = lastCall();
    expect(url).toContain("/api/submissions");
    expect(options.method).toBe("POST");
    expect(options.body).toBeInstanceOf(FormData);
  });

  it("requestReport posts JSON", async () => {
    stubFetch({ id: "r1", emailSent: true });
    const res = await api.requestReport({ subject: "s", message: "m", email: "a@b.co" });
    expect(res.id).toBe("r1");
    expect(lastCall().url).toContain("/api/report-requests");
    expect(JSON.parse(lastCall().options.body as string).email).toBe("a@b.co");
  });

  it("createInvite sends purpose and email", async () => {
    stubFetch({ id: "i1", token: "t", status: "ACTIVE", purpose: "ONBOARDING", link: "l" });
    await api.createInvite("ops@x.co", "ONBOARDING");
    expect(lastCall().url).toContain("/api/invites");
    expect(lastCall().options.method).toBe("POST");
    expect(JSON.parse(lastCall().options.body as string).email).toBe("ops@x.co");
  });

  it("evaluateSubmission posts the submission id", async () => {
    stubFetch({ score: 80, explanation: "ok", decision: "PROCEED" });
    expect((await api.evaluateSubmission("s1")).score).toBe(80);
    expect(lastCall().url).toContain("/api/score");
  });

  it("createDistributor / importDistributors post JSON", async () => {
    stubFetch({ id: "d1" } as never);
    await api.createDistributor({ name: "Dist", country: "SA", city: "Riyadh", attributes: {}, channels: [] } as never);
    expect(lastCall().url).toContain("/api/distributors");

    stubFetch({ imported: 2 });
    expect((await api.importDistributors([])).imported).toBe(2);
  });

  it("syncDistributorsFromSheet forwards the access token in the body", async () => {
    stubFetch({ imported: 1, updated: 0, skipped: 0, errors: [] });
    await api.syncDistributorsFromSheet("google-tok");
    expect(JSON.parse(lastCall().options.body as string).accessToken).toBe("google-tok");
  });

  it("recalcDataTiers / recalcDistributorTier post to their routes", async () => {
    stubFetch({ updated: 3 });
    await api.recalcDataTiers();
    expect(lastCall().url).toContain("/api/distributors/data-tier/recalc");

    stubFetch({ dataTier: 2 });
    await api.recalcDistributorTier("d1");
    expect(lastCall().url).toContain("/api/distributors/d1/recalc-tier");
  });

  it("findMatches posts to the match route", async () => {
    stubFetch([{ id: "m1" } as never]);
    await api.findMatches("s1");
    expect(lastCall().url).toContain("/api/submissions/s1/match");
    expect(lastCall().options.method).toBe("POST");
  });

  it("extractCatalogue returns the mapping; surfaces server error text", async () => {
    stubFetch({ catalogueData: {}, catalogueExtractedAt: "", fieldMapping: { matched: [], additional: [] } });
    expect((await api.extractCatalogue("s1")).fieldMapping).toBeDefined();

    stubFetch({}, { ok: false, status: 422, errorBody: { error: "no files" } });
    await expect(api.extractCatalogue("s1")).rejects.toThrow("no files");
  });

  it("applyCatalogueMapping posts additionalFields", async () => {
    stubFetch({});
    await api.applyCatalogueMapping("s1", [{ key: "k", value: "v" }]);
    expect(JSON.parse(lastCall().options.body as string).additionalFields).toEqual([{ key: "k", value: "v" }]);
    expect(lastCall().url).toContain("/api/submissions/s1/apply-catalogue-mapping");
  });

  it("createCustomer / createCustomerProfile / convertSubmissionToCustomer", async () => {
    stubFetch({ id: "c1" } as never);
    await api.createCustomer({} as never);
    expect(lastCall().url).toContain("/api/customers");

    stubFetch({ id: "c2" } as never);
    await api.createCustomerProfile({} as never);
    expect(lastCall().url).toContain("/api/customers/profile");

    stubFetch({ id: "c3" } as never);
    expect((await api.convertSubmissionToCustomer("s1")).id).toBe("c3");
    expect(lastCall().url).toContain("/api/customers/from-submission/s1");
  });

  it("convertSubmissionToCustomer surfaces the server error", async () => {
    stubFetch({}, { ok: false, status: 409, errorBody: { error: "already a customer" } });
    await expect(api.convertSubmissionToCustomer("s1")).rejects.toThrow("already a customer");
  });

  it("uploadCustomerLogo posts FormData", async () => {
    stubFetch({ id: "c1" } as never);
    const file = new Blob(["x"]) as unknown as File;
    await api.uploadCustomerLogo("c1", file);
    expect(lastCall().url).toContain("/api/customers/c1/logo");
    expect(lastCall().options.body).toBeInstanceOf(FormData);
  });
});

// ── Editing (PUT / PATCH / DELETE) functions ────────────────────────────────

describe("editing (PUT / PATCH / DELETE)", () => {
  it("updateDistributor puts the payload; includes googleAccessToken when given", async () => {
    stubFetch({ id: "d1" } as never);
    const data = { name: "D", country: "SA", city: "Jeddah", attributes: {}, channels: [] } as never;

    await api.updateDistributor("d1", data);
    expect(lastCall().options.method).toBe("PUT");
    expect(lastCall().url).toContain("/api/distributors/d1");
    expect(JSON.parse(lastCall().options.body as string).googleAccessToken).toBeUndefined();

    await api.updateDistributor("d1", data, "g-tok");
    expect(JSON.parse(lastCall().options.body as string).googleAccessToken).toBe("g-tok");
  });

  it("deleteDistributor / deleteInvite / deleteSubmission / deleteCustomer send DELETE", async () => {
    stubFetch({});
    await api.deleteDistributor("d1");
    expect(lastCall().url).toContain("/api/distributors/d1");
    expect(lastCall().options.method).toBe("DELETE");

    await api.deleteInvite("i1");
    expect(lastCall().url).toContain("/api/invites/i1");

    await api.deleteSubmission("s1");
    expect(lastCall().url).toContain("/api/submissions/s1");

    await api.deleteCustomer("c1");
    expect(lastCall().url).toContain("/api/customers/c1");
    expect(lastCall().options.method).toBe("DELETE");
  });

  it("setCustomerCategory PATCHes the category", async () => {
    stubFetch({ id: "c1" } as never);
    await api.setCustomerCategory("c1", "POTENTIAL");
    expect(lastCall().options.method).toBe("PATCH");
    expect(lastCall().url).toContain("/api/customers/c1/category");
    expect(JSON.parse(lastCall().options.body as string).category).toBe("POTENTIAL");
  });

  it("a non-ok edit response throws the documented error", async () => {
    stubFetch({}, { ok: false, status: 403 });
    await expect(api.deleteDistributor("d1")).rejects.toThrow("Failed to delete distributor");
  });
});
