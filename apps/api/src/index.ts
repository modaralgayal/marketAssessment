import express from "express";
import { pathToFileURL } from "node:url";
import helmet from "helmet";
import cors from "cors";
import { env } from "./env.js";
import { submissionsRouter } from "./routes/submissions.js";
import { invitesRouter } from "./routes/invites.js";
import { reportRequestsRouter } from "./routes/reportRequests.js";
import { filesRouter } from "./routes/files.js";
import { scoreRouter } from "./routes/score.js";
import { distributorsRouter } from "./routes/distributors.js";
import { matchesRouter } from "./routes/matches.js";
import { catalogueRouter } from "./routes/catalogue.js";
import { customersRouter } from "./routes/customers.js";
import { accountsRouter } from "./routes/accounts.js";
import { privacyRouter } from "./routes/privacy.js";
import { manufacturerProfilesRouter } from "./routes/manufacturerProfiles.js";
import { buyerProfilesRouter } from "./routes/buyerProfiles.js";
import { opportunityCardsRouter } from "./routes/opportunityCards.js";
import { matchSuggestionsRouter } from "./routes/matchSuggestions.js";
import { accessRequestsRouter } from "./routes/accessRequests.js";
import { sourcingInquiriesRouter } from "./routes/sourcingInquiries.js";
import { activityRouter } from "./routes/activity.js";
import { conversationsRouter } from "./routes/conversations.js";
import { requireAdmin } from "./middleware/requireAdmin.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { isOriginAllowed } from "./lib/corsOrigin.js";
import { sessionRouter } from "./routes/session.js";
import { noStore, originGuard, globalLimiter } from "./middleware/security.js";

export const app = express();

app.set("trust proxy", 1); // behind Render's proxy — needed for rate-limit IP detection
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // needed for file downloads
    contentSecurityPolicy: false, // disabled for now — the web frontend is a separate SPA
  }),
);
// Allow the configured web origin (comma-separated list, from WEB_ORIGIN) plus
// any localhost / 127.0.0.1 origin so local dev (web on :5173 → API on :3000)
// works without exposing the API to arbitrary third-party origins.
app.use(
  cors({
    origin: (origin, cb) => {
      // Deny without an error: the browser simply gets no CORS grant, and the
      // origin guard answers cross-site writes with a clean 403.
      cb(null, isOriginAllowed(origin));
    },
    credentials: true, // session cookie is sent cross-origin from the web app
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use("/api", noStore); // no API response is cacheable (accounts, files, PII)
app.use("/api", originGuard); // reject cross-site writes and cookie-bearing writes without Origin
app.use("/api", globalLimiter); // global 200 req / 15 min per IP (health excluded)

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Lightweight admin check used by the SPA to bounce non-admins after sign-in.
app.get("/api/admin/me", requireAdmin, (req, res) => {
  res.json({ email: req.admin!.email });
});

app.use("/api/auth/session", sessionRouter);
app.use("/api/score", scoreRouter);
app.use("/api/submissions", submissionsRouter);
app.use("/api/submissions", matchesRouter);
app.use("/api/invites", invitesRouter);
app.use("/api/report-requests", reportRequestsRouter);
app.use("/api/files", filesRouter);
app.use("/api/distributors", distributorsRouter);
app.use("/api", catalogueRouter);
app.use("/api/customers", customersRouter);
app.use("/api/accounts", accountsRouter);
app.use("/api/privacy-policy", privacyRouter);
app.use("/api/manufacturer-profile", manufacturerProfilesRouter);
app.use("/api/buyer-profile", buyerProfilesRouter);
app.use("/api/opportunity-cards", opportunityCardsRouter);
app.use("/api/match-suggestions", matchSuggestionsRouter);
app.use("/api/access-requests", accessRequestsRouter);
app.use("/api/sourcing-inquiries", sourcingInquiriesRouter);
app.use("/api/activity", activityRouter);
app.use("/api/conversations", conversationsRouter);

app.use(errorHandler);

// Only start the HTTP server when this module is the entry point. When imported
// by tests (supertest), `app` is used directly without binding a port.
const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
if (isMain) {
  app.listen(env.PORT, () => {
    console.log(
      `API listening on http://localhost:${env.PORT} (origin: ${env.WEB_ORIGIN})`,
    );
  });
}
