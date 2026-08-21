import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading)
    return <div className="p-8 text-slate-500">Loading session...</div>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
export function RoleGuard({ roles }: { roles: string[] }) {
  const { user } = useAuth();
  return user && roles.includes(user.role.name) ? (
    <Outlet />
  ) : (
    <Navigate to="/" replace />
  );
}
