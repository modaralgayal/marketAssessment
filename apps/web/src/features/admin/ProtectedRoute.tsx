import { Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useAuth } from "../../lib/auth";
import { checkAdminAccess } from "../../lib/api";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  // Identity travels in the httpOnly session cookie, not a JS-held token.
  // Only ask the server when someone is signed in; re-check per signed-in user.
  const admin = useQuery({
    queryKey: ["admin-access", user?.email ?? null],
    queryFn: checkAdminAccess,
    enabled: !!user,
    retry: false,
    staleTime: 60_000,
  });

  if (loading || (user && admin.isPending)) {
    return <div className="p-16 text-center text-sm text-brand-muted">Loading…</div>;
  }
  if (!user || admin.data !== true) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}
