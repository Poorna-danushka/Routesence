import { Link, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthProvider";
import LoginPage from "./pages/LoginPage";
import PublicHomePage from "./pages/PublicHomePage";
import {
  CustomersPage,
  DeliveriesPage,
  DriversPage,
  UsersPage,
  VehiclesPage,
} from "./pages/ManagementPages";
import { ProtectedRoute, RoleGuard } from "./routes/ProtectedRoute";
import { RouteDetailPage, NewRoutePage, RoutesPage } from "./pages/RoutesPage";
import { dashboardSummary } from "./services/api";
import { useQuery } from "@tanstack/react-query";
import { TrackingPage, TrackingRoutePage } from "./pages/TrackingPage";

const navigation = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Users", href: "/users", roles: ["ADMIN"] },
  { label: "Customers", href: "/customers" },
  { label: "Drivers", href: "/drivers", roles: ["ADMIN", "DISPATCHER"] },
  { label: "Vehicles", href: "/vehicles", roles: ["ADMIN", "DISPATCHER"] },
  { label: "Deliveries", href: "/deliveries", roles: ["ADMIN", "DISPATCHER"] },
  {
    label: "Routes",
    href: "/routes",
    roles: ["ADMIN", "DISPATCHER", "DRIVER"],
  },
  {
    label: "Tracking",
    href: "/tracking",
    roles: ["ADMIN", "DISPATCHER", "DRIVER"],
  },
];

function Layout() {
  const { user, signOut } = useAuth();
  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-slate-950 px-6 py-4 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6">
          <Link to="/dashboard" className="text-xl font-bold">
            RouteSense
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-slate-300 sm:inline">
              {user?.firstName} {user?.lastName} · {user?.role.name}
            </span>
            <button
              onClick={() => void signOut()}
              className="rounded-lg border border-white/30 px-3 py-2 transition hover:bg-white/10"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl flex-col gap-8 p-6 lg:flex-row lg:p-8">
        <aside className="lg:w-56">
          <nav className="flex gap-2 overflow-auto lg:flex-col">
            {navigation.map((item) => {
              if (item.roles && !item.roles.includes(user?.role.name ?? "")) {
                return null;
              }
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className="whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-blue-600"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <section className="min-w-0 flex-1">
          <Outlet />
        </section>
      </div>
    </main>
  );
}

function DashboardPage() {
  const { user } = useAuth();
  const summary = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: dashboardSummary,
  });
  const routeCount = Object.values(summary.data?.routes ?? {}).reduce(
    (total, count) => total + (count ?? 0),
    0,
  );
  const deliveryCount = Object.values(summary.data?.deliveries ?? {}).reduce(
    (total, count) => total + (count ?? 0),
    0,
  );
  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
          Operations dashboard
        </p>
        <h1 className="mt-3 text-4xl font-bold">Welcome, {user?.firstName}</h1>
        <p className="mt-3 max-w-2xl text-slate-500">
          Manage delivery orders and your logistics operation from RouteSense.
        </p>
      </div>
      {summary.isLoading && (
        <div className="rounded-xl bg-white p-5 text-slate-500 shadow-sm">
          Loading live metrics…
        </div>
      )}
      {summary.isError && (
        <div className="rounded-xl bg-red-50 p-5 text-red-700">
          Live metrics are unavailable right now.
        </div>
      )}
      {summary.data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Routes", routeCount],
            ["Deliveries", deliveryCount],
            ["Today's routes", summary.data.todayRoutes],
            ["Available vehicles", summary.data.availableVehicles],
            ["Active routes", summary.data.tracking.activeRoutes],
            ["Stale routes", summary.data.tracking.staleRoutes],
            [
              "In-progress deliveries today",
              summary.data.tracking.today.inProgressDeliveries,
            ],
            [
              "Completed deliveries today",
              summary.data.tracking.today.completedDeliveries,
            ],
            [
              "Failed deliveries today",
              summary.data.tracking.today.failedDeliveries,
            ],
            [
              "Last tracking update",
              summary.data.tracking.lastUpdate
                ? new Date(summary.data.tracking.lastUpdate).toLocaleString()
                : "None",
            ],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-2 text-3xl font-bold">{value}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicHomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route element={<RoleGuard roles={["ADMIN"]} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route element={<RoleGuard roles={["ADMIN", "DISPATCHER"]} />}>
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/drivers" element={<DriversPage />} />
            <Route path="/vehicles" element={<VehiclesPage />} />
            <Route path="/deliveries" element={<DeliveriesPage />} />
          </Route>
          <Route
            element={<RoleGuard roles={["ADMIN", "DISPATCHER", "DRIVER"]} />}
          >
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/routes/new" element={<NewRoutePage />} />
            <Route path="/routes/:id" element={<RouteDetailPage />} />
          </Route>
          <Route
            element={<RoleGuard roles={["ADMIN", "DISPATCHER", "DRIVER"]} />}
          >
            <Route path="/tracking" element={<TrackingPage />} />
            <Route
              path="/tracking/routes/:id"
              element={<TrackingRoutePage />}
            />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
