import { Suspense, lazy, useEffect, type ComponentType } from "react";
import { Routes, Route, Navigate, useParams, useNavigate, useLocation } from "react-router-dom";
import ProtectedRoute from "./features/admin/ProtectedRoute";
import RequireRole from "./features/auth/RequireRole";
import PublicOnlyRoute from "./features/auth/PublicOnlyRoute";
import ErrorBoundary from "./components/ErrorBoundary";
import { useAuth } from "./lib/auth";
import { setUnauthorizedHandler } from "./lib/api";

/**
 * Route-level code splitting: each page is its own chunk, loaded on first visit.
 * Named exports are adapted to `default` so React.lazy can load them.
 */
function lazyNamed<P extends object = object>(loader: () => Promise<Record<string, unknown>>, name: string) {
  return lazy(() => loader().then((m) => ({ default: m[name] as ComponentType<P> })));
}

const FormPage = lazy(() => import("./features/form/FormPage"));
const AdminLogin = lazy(() => import("./features/admin/AdminLogin"));
const DistributorList = lazy(() => import("./features/admin/DistributorList"));
const DistributorProfile = lazy(() => import("./features/admin/DistributorProfile"));
const DistributorForm = lazy(() => import("./features/admin/DistributorForm"));
const CustomerList = lazy(() => import("./features/admin/CustomerList"));
const CustomerForm = lazy(() => import("./features/admin/CustomerForm"));
const CustomerProfile = lazy(() => import("./features/admin/CustomerProfile"));
const CustomerProfileForm = lazy(() => import("./features/admin/CustomerProfileForm"));
const Signup = lazy(() => import("./features/auth/Signup"));
const Login = lazy(() => import("./features/auth/Login"));
const ResetPassword = lazy(() => import("./features/auth/ResetPassword"));
const AccessRequests = lazy(() => import("./features/admin/AccessRequests"));
const AccountsList = lazy(() => import("./features/admin/AccountsList"));
const Invites = lazy(() => import("./features/admin/Invites"));
const ReceivedCards = lazy(() => import("./features/admin/ReceivedCards"));
const ManufacturerDashboard = lazy(() => import("./features/manufacturer/ManufacturerDashboard"));
const ManufacturerOverviewRoute = lazyNamed(() => import("./features/manufacturer/ManufacturerDashboard"), "ManufacturerOverviewRoute");
const ManufacturerCardsRoute = lazyNamed(() => import("./features/manufacturer/ManufacturerDashboard"), "ManufacturerCardsRoute");
const BuyerDashboard = lazy(() => import("./features/buyer/BuyerDashboard"));
const BuyerOverviewRoute = lazyNamed(() => import("./features/buyer/BuyerDashboard"), "BuyerOverviewRoute");
const BuyerMarketRoute = lazyNamed(() => import("./features/buyer/BuyerDashboard"), "BuyerMarketRoute");
const AccountSettings = lazy(() => import("./features/settings/AccountSettings"));
const ConversationsPanel = lazy(() => import("./features/conversation/ConversationsPanel"));
const BuyerEngagementPanel = lazy(() => import("./features/manufacturer/BuyerEngagementPanel"));
const SourcingInquiryPanel = lazy(() => import("./features/buyer/SourcingInquiryPanel"));
const ManufacturerProfileForm = lazy(() => import("./features/manufacturer/ManufacturerProfileForm"));
const ManufacturerPublicProfile = lazy(() => import("./features/manufacturer/ManufacturerPublicProfile"));
const BuyerProfileForm = lazy(() => import("./features/buyer/BuyerProfileForm"));
const BuyerPublicProfile = lazy(() => import("./features/buyer/BuyerPublicProfile"));
const MarketingPage = lazyNamed<{ route: string }>(() => import("./features/marketing/pages"), "MarketingPage");

function RouteFallback() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">
      Loading…
    </div>
  );
}

function MarketingPageFromSlug() {
  const { slug } = useParams();
  return <MarketingPage route={slug ?? "home"} />;
}

export default function App() {
  const { logout, account } = useAuth();
  const navigate = useNavigate();

  // When any authenticated request returns 401 (session cookie expired or
  // revoked) on an already-established session, sign the user out app-wide and
  // return them to the sign-in page instead of surfacing raw API errors.
  // We deliberately do NOT fire this while an account is still being resolved
  // right after sign-in: a 401 there means the session couldn't be established
  // (e.g. the server rejected the token), and auto-logging-out would bounce the
  // user back to /login in a loop with no explanation. The sign-in UI surfaces
  // the real error in that case.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!account) return;
      void logout().finally(() => navigate("/login", { replace: true }));
    });
  }, [logout, navigate, account]);

  const location = useLocation();

  return (
    <Suspense fallback={<RouteFallback />}>
      <ErrorBoundary key={location.pathname}>
      <Routes>
        {/* Legacy standalone assessment form. Reached only at its own path via a
            form-invite link — there is intentionally NO global invite-lock, so
            /signup and every other route render normally and account-invite
            links are never hijacked into the form. */}
        <Route path="/assessment" element={<FormPage standalone />} />

        {/* Self-service sign-up (invite-gated account creation). */}
        <Route path="/signup" element={<Signup />} />

        {/* Self-service sign-in for existing buyer/manufacturer accounts. */}
        <Route path="/login" element={<Login />} />

        {/* Complete a password reset from the emailed link. */}
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Buyer & Manufacturer dashboards (separate, role-gated). Tabs are
            real nested routes so the browser Back/Forward moves between them. */}
        <Route
          path="/manufacturer"
          element={
            <RequireRole roles={["MANUFACTURER"]}>
              <ManufacturerDashboard />
            </RequireRole>
          }
        >
          <Route index element={<ManufacturerOverviewRoute />} />
          <Route path="cards" element={<ManufacturerCardsRoute />} />
          <Route path="engagement" element={<BuyerEngagementPanel />} />
          <Route path="conversations" element={<ConversationsPanel />} />
          <Route path="profile" element={<ManufacturerProfileForm />} />
          <Route path="*" element={<Navigate to="/manufacturer" replace />} />
        </Route>
        <Route
          path="/buyer"
          element={
            <RequireRole roles={["BUYER"]}>
              <BuyerDashboard />
            </RequireRole>
          }
        >
          <Route index element={<BuyerOverviewRoute />} />
          <Route path="inquiries" element={<SourcingInquiryPanel />} />
          <Route path="market" element={<BuyerMarketRoute />} />
          <Route path="conversations" element={<ConversationsPanel />} />
          <Route path="profile" element={<BuyerProfileForm />} />
          <Route path="*" element={<Navigate to="/buyer" replace />} />
        </Route>

        {/* Self-service account settings (change password/email, privacy, export, delete). */}
        <Route
          path="/settings"
          element={
            <RequireRole roles={["BUYER", "MANUFACTURER"]}>
              <AccountSettings />
            </RequireRole>
          }
        />

        {/* Admin — kept in the existing app, outside the marketing shell. */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Navigate to="/admin/access-requests" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/distributors"
          element={
            <ProtectedRoute>
              <DistributorList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/distributors/new"
          element={
            <ProtectedRoute>
              <DistributorForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/distributors/:id"
          element={
            <ProtectedRoute>
              <DistributorProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/distributors/:id/edit"
          element={
            <ProtectedRoute>
              <DistributorForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers"
          element={
            <ProtectedRoute>
              <CustomerList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers/new"
          element={
            <ProtectedRoute>
              <CustomerForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers/new-profile"
          element={
            <ProtectedRoute>
              <CustomerProfileForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers/:id"
          element={
            <ProtectedRoute>
              <CustomerProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers/:id/edit"
          element={
            <ProtectedRoute>
              <CustomerForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/access-requests"
          element={
            <ProtectedRoute>
              <AccessRequests />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/accounts"
          element={
            <ProtectedRoute>
              <AccountsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/invites"
          element={
            <ProtectedRoute>
              <Invites />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/received-cards"
          element={
            <ProtectedRoute>
              <ReceivedCards />
            </ProtectedRoute>
          }
        />

        {/* Renewed marketing site (HTML prototype port) inside the shared shell.
            Guarded: signed-in account holders are sent to their workspace. */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<MarketingPage route="home" />} />
          <Route path="/for-exporting" element={<MarketingPage route="for-exporting" />} />
          <Route path="/for-sourcing" element={<MarketingPage route="for-sourcing" />} />
          <Route
            path="/for-governments-and-associations"
            element={<MarketingPage route="for-governments-and-associations" />}
          />
          <Route path="/contact" element={<MarketingPage route="contact" />} />
          <Route path="/privacy" element={<MarketingPage route="privacy" />} />
          <Route path="/start-trading" element={<MarketingPage route="start-trading" />} />
          <Route path="/for-manufacturers" element={<MarketingPage route="home-copy" />} />
          <Route path="/insights" element={<MarketingPage route="insights" />} />
          <Route path="/:slug" element={<MarketingPageFromSlug />} />
        </Route>

        {/* Public profile pages (visible to any signed-in account, used from
            opportunity cards + conversations to identify who you're dealing with). */}
        <Route
          path="/manufacturer/:accountId/profile"
          element={
            <RequireRole roles={["BUYER", "MANUFACTURER", "ADMIN"]}>
              <ManufacturerPublicProfile />
            </RequireRole>
          }
        />
        <Route
          path="/buyer/:accountId/profile"
          element={
            <RequireRole roles={["BUYER", "MANUFACTURER", "ADMIN"]}>
              <BuyerPublicProfile />
            </RequireRole>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </ErrorBoundary>
    </Suspense>
  );
}
