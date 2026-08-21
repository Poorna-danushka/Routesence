import { Link, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthProvider";
import { ProtectedRoute, RoleGuard } from "./routes/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import {
  DeliveriesPage,
  DriversPage,
  UsersPage,
  VehiclesPage,
} from "./pages/ManagementPages";
function Layout() {
  const { user, signOut } = useAuth();
  return (
    <main className="min-h-screen bg-slate-100">
      <nav className="flex items-center justify-between bg-slate-950 px-8 py-5 text-white">
        <Link to="/" className="text-xl font-semibold">
          Smart Logistics
        </Link>
        <div className="flex items-center gap-5 text-sm">
          <Link to="/users">Users</Link>
          <Link to="/drivers">Drivers</Link>
          <Link to="/vehicles">Vehicles</Link>
          <Link to="/deliveries">Deliveries</Link>
          <span>
            {user?.firstName} ({user?.role.name})
          </span>
          <button
            onClick={() => void signOut()}
            className="rounded border border-white/30 px-3 py-1"
          >
            Sign out
          </button>
        </div>
      </nav>
      <div className="mx-auto max-w-6xl p-8">
        <Outlet />
      </div>
    </main>
  );
}
function Home() {
  const { user } = useAuth();
  return (
    <section className="rounded-2xl bg-white p-10 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
        Operations workspace
      </p>
      <h1 className="mt-3 text-4xl font-bold">Welcome, {user?.firstName}</h1>
      <p className="mt-3 text-slate-500">
        Manage delivery orders and their lifecycle from one workspace.
      </p>
    </section>
  );
}
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route element={<RoleGuard roles={["ADMIN"]} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route element={<RoleGuard roles={["ADMIN", "DISPATCHER"]} />}>
            <Route path="/drivers" element={<DriversPage />} />
            <Route path="/vehicles" element={<VehiclesPage />} />
            <Route path="/deliveries" element={<DeliveriesPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
