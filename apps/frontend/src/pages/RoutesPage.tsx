import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assignRoute,
  changeRouteStatus,
  changeRouteStopStatus,
  createRoute,
  deliveries,
  drivers,
  routeDetail,
  routeList,
  reorderRouteStops,
  updateRoute,
  vehicles,
  type Route,
  type RouteStatus,
  type RouteStopStatus,
} from "../services/api";

const statuses: RouteStatus[] = [
  "DRAFT",
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];
const badge = (status: string) =>
  `rounded-full px-2.5 py-1 text-xs font-semibold ${
    status === "IN_PROGRESS"
      ? "bg-blue-100 text-blue-700"
      : status === "COMPLETED"
        ? "bg-emerald-100 text-emerald-700"
        : status === "CANCELLED"
          ? "bg-red-100 text-red-700"
          : "bg-slate-100 text-slate-700"
  }`;
function ErrorState({ message }: { message: string }) {
  return (
    <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{message}</p>
  );
}
function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed p-10 text-center text-slate-500">
      {children}
    </div>
  );
}

export function RoutesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const query = useQuery({
    queryKey: ["routes", search, status],
    queryFn: () =>
      routeList({
        ...(search ? { search } : {}),
        ...(status ? { status } : {}),
      }),
  });
  const rows = query.data ?? [];
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
            RouteSense operations
          </p>
          <h1 className="mt-2 text-3xl font-bold">Routes & sequencing</h1>
          <p className="mt-1 text-slate-500">
            Plan assignments and keep every delivery in a deliberate order.
          </p>
        </div>
        <Link
          to="/routes/new"
          className="rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
        >
          Create route
        </Link>
      </div>
      <div className="flex flex-wrap gap-3 rounded-xl bg-white p-4 shadow-sm">
        <input
          className="min-w-64 flex-1 rounded-lg border p-3"
          placeholder="Search route number, name, or location"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="rounded-lg border p-3"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {statuses.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </div>
      {query.isLoading && <EmptyState>Loading routes…</EmptyState>}
      {query.isError && (
        <ErrorState message="Routes could not be loaded. Please try again." />
      )}
      {!query.isLoading && !query.isError && rows.length === 0 && (
        <EmptyState>No routes match your filters.</EmptyState>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((route) => (
          <Link
            key={route.id}
            to={`/routes/${route.id}`}
            className="rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-sm text-blue-600">
                  {route.routeNumber}
                </p>
                <h2 className="mt-1 text-lg font-bold">{route.name}</h2>
              </div>
              <span className={badge(route.status)}>
                {route.status.replace("_", " ")}
              </span>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              {route.origin} <span className="mx-1 text-slate-400">→</span>{" "}
              {route.destination}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-sm">
              <div>
                <p className="text-slate-500">Route date</p>
                <p className="font-semibold">
                  {new Date(route.routeDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Stops</p>
                <p className="font-semibold">{route._count?.stops ?? 0}</p>
              </div>
              <div>
                <p className="text-slate-500">Driver</p>
                <p className="font-semibold">
                  {route.driver?.user
                    ? `${route.driver.user.firstName} ${route.driver.user.lastName}`
                    : "Unassigned"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Vehicle</p>
                <p className="font-semibold">
                  {route.vehicle?.registrationNumber ?? "Unassigned"}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function RouteDetailPage() {
  const { id } = useParams();
  const client = useQueryClient();
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [deliveryId, setDeliveryId] = useState("");
  const query = useQuery({
    queryKey: ["route", id],
    queryFn: () => routeDetail(id!),
    enabled: Boolean(id),
  });
  const driversQuery = useQuery({ queryKey: ["drivers"], queryFn: drivers });
  const vehiclesQuery = useQuery({ queryKey: ["vehicles"], queryFn: vehicles });
  const deliveriesQuery = useQuery({
    queryKey: ["deliveries-for-route"],
    queryFn: () => deliveries(),
  });
  const route = query.data;
  const update = useMutation({
    mutationFn: () =>
      assignRoute(id!, {
        driverId: driverId || null,
        vehicleId: vehicleId || null,
        expectedVersion: route?.version,
      }),
    onSuccess: (next) => {
      client.setQueryData(["route", id], next);
      void client.invalidateQueries({ queryKey: ["routes"] });
    },
  });
  const statusUpdate = useMutation({
    mutationFn: (nextStatus: RouteStatus) =>
      changeRouteStatus(id!, nextStatus, route?.version),
    onSuccess: (next) => {
      client.setQueryData(["route", id], next);
      void client.invalidateQueries({ queryKey: ["routes"] });
    },
  });
  const reorder = useMutation({
    mutationFn: (next: Route) =>
      reorderRouteStops(
        id!,
        (next.stops ?? []).map((stop, index) => ({
          deliveryId: stop.deliveryId,
          stopOrder: index + 1,
        })),
        route?.version,
      ),
    onSuccess: (next) => {
      client.setQueryData(["route", id], next);
      void client.invalidateQueries({ queryKey: ["routes"] });
    },
  });
  const stopStatus = useMutation({
    mutationFn: ({
      stopId,
      status,
    }: {
      stopId: string;
      status: RouteStopStatus;
    }) => changeRouteStopStatus(id!, stopId, status, route?.version),
    onSuccess: (next) => {
      client.setQueryData(["route", id], next);
      void client.invalidateQueries({ queryKey: ["routes"] });
    },
  });
  const stops = route?.stops ?? [];
  const addStop = useMutation({
    mutationFn: () =>
      updateRoute(id!, {
        stops: [
          ...stops.map((stop) => ({
            deliveryId: stop.deliveryId,
            stopOrder: stop.stopOrder,
          })),
          { deliveryId, stopOrder: stops.length + 1 },
        ],
        expectedVersion: route?.version,
      }),
    onSuccess: (next) => {
      setDeliveryId("");
      client.setQueryData(["route", id], next);
      void client.invalidateQueries({ queryKey: ["routes"] });
      void client.invalidateQueries({ queryKey: ["deliveries-for-route"] });
    },
  });
  if (query.isLoading) return <EmptyState>Loading route details…</EmptyState>;
  if (query.isError || !route)
    return <ErrorState message="Route details could not be loaded." />;
  const nextStatuses: Record<RouteStatus, RouteStatus[]> = {
    DRAFT: ["PLANNED", "CANCELLED"],
    PLANNED: ["IN_PROGRESS", "CANCELLED", "DRAFT"],
    IN_PROGRESS: ["COMPLETED", "CANCELLED"],
    COMPLETED: [],
    CANCELLED: [],
  };
  return (
    <section className="space-y-6">
      <Link to="/routes" className="text-sm font-semibold text-blue-600">
        ← Back to routes
      </Link>
      <Link
        to={`/tracking/routes/${id}`}
        className="inline-flex rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
      >
        Open live tracking
      </Link>
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-sm text-blue-600">
              {route.routeNumber}
            </p>
            <h1 className="mt-1 text-3xl font-bold">{route.name}</h1>
            <p className="mt-3 text-slate-600">
              {route.origin} → {route.destination}
            </p>
          </div>
          <span className={badge(route.status)}>
            {route.status.replace("_", " ")}
          </span>
        </div>
        <div className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-3">
          <div>
            <p className="text-sm text-slate-500">Route date</p>
            <p className="font-semibold">
              {new Date(route.routeDate).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Stops</p>
            <p className="font-semibold">{stops.length}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Last updated</p>
            <p className="font-semibold">
              {new Date(route.updatedAt).toLocaleString()}
            </p>
          </div>
        </div>
      </div>
      {(update.isError ||
        statusUpdate.isError ||
        reorder.isError ||
        addStop.isError) && (
        <ErrorState message="That change could not be saved. Refresh and try again." />
      )}
      {stopStatus.isError && (
        <ErrorState message="The stop status could not be saved. Refresh and try again." />
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Ordered stops</h2>
            <button
              className="rounded-lg border px-3 py-2 text-sm"
              onClick={() =>
                reorder.mutate({ ...route, stops: [...stops].reverse() })
              }
              disabled={stops.length < 2 || reorder.isPending}
            >
              Reverse order
            </button>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <select
              className="min-w-64 flex-1 rounded-lg border p-3"
              value={deliveryId}
              onChange={(event) => setDeliveryId(event.target.value)}
            >
              <option value="">Add an unassigned delivery…</option>
              {(
                deliveriesQuery.data as
                  | Array<{
                      id: string;
                      referenceNumber: string;
                      routeId?: string | null;
                      status: string;
                    }>
                  | undefined
              )
                ?.filter(
                  (delivery) =>
                    !delivery.routeId &&
                    !["DELIVERED", "CANCELLED"].includes(delivery.status),
                )
                .map((delivery) => (
                  <option key={delivery.id} value={delivery.id}>
                    {delivery.referenceNumber}
                  </option>
                ))}
            </select>
            <button
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
              onClick={() => addStop.mutate()}
              disabled={!deliveryId || addStop.isPending}
            >
              {addStop.isPending ? "Adding…" : "Add stop"}
            </button>
          </div>
          {stops.length === 0 ? (
            <div className="mt-5">
              <EmptyState>
                No deliveries have been added to this route.
              </EmptyState>
            </div>
          ) : (
            <ol className="mt-5 space-y-3">
              {stops.map((stop) => (
                <li key={stop.id} className="flex gap-4 rounded-xl border p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                    {stop.stopOrder}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {stop.delivery.referenceNumber} ·{" "}
                      {stop.delivery.recipientName}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {stop.delivery.deliveryAddress}
                    </p>
                    <span className={`${badge(stop.status)} mt-2 inline-block`}>
                      {stop.status.replace("_", " ")}
                    </span>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(
                        {
                          PENDING: ["ARRIVED", "FAILED", "SKIPPED"],
                          ARRIVED: ["DELIVERED", "FAILED"],
                          FAILED: ["PENDING", "SKIPPED"],
                          DELIVERED: [],
                          SKIPPED: ["PENDING"],
                        } as Record<RouteStopStatus, RouteStopStatus[]>
                      )[stop.status].map((next) => (
                        <button
                          key={next}
                          className="rounded-md border px-2 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600"
                          onClick={() =>
                            stopStatus.mutate({ stopId: stop.id, status: next })
                          }
                          disabled={stopStatus.isPending}
                        >
                          Mark {next.replace("_", " ").toLowerCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
        <aside className="space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold">Assignment</h2>
            <select
              className="mt-4 w-full rounded-lg border p-3"
              value={driverId || route.driverId || ""}
              onChange={(event) => setDriverId(event.target.value)}
            >
              <option value="">Select active driver</option>
              {(
                driversQuery.data as
                  | Array<{
                      id: string;
                      licenseNumber: string;
                      availabilityStatus: string;
                      user?: { isActive: boolean };
                    }>
                  | undefined
              )
                ?.filter(
                  (driver) =>
                    driver.availabilityStatus === "AVAILABLE" &&
                    driver.user?.isActive,
                )
                .map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.licenseNumber}
                  </option>
                ))}
            </select>
            <select
              className="mt-3 w-full rounded-lg border p-3"
              value={vehicleId || route.vehicleId || ""}
              onChange={(event) => setVehicleId(event.target.value)}
            >
              <option value="">Select available vehicle</option>
              {(
                vehiclesQuery.data as
                  | Array<{
                      id: string;
                      registrationNumber?: string;
                      type: string;
                      status: string;
                    }>
                  | undefined
              )
                ?.filter((vehicle) => vehicle.status === "AVAILABLE")
                .map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.registrationNumber ?? vehicle.type}
                  </option>
                ))}
            </select>
            <button
              className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
              onClick={() => update.mutate()}
              disabled={update.isPending || (!driverId && !vehicleId)}
            >
              {update.isPending ? "Saving…" : "Save assignment"}
            </button>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold">Lifecycle</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {nextStatuses[route.status].map((next) => (
                <button
                  key={next}
                  className="rounded-lg border px-3 py-2 text-sm font-semibold hover:border-blue-500 hover:text-blue-600"
                  onClick={() => statusUpdate.mutate(next)}
                  disabled={statusUpdate.isPending}
                >
                  {next.replace("_", " ")}
                </button>
              ))}
            </div>
            {nextStatuses[route.status].length === 0 && (
              <p className="mt-3 text-sm text-slate-500">
                This route has reached a terminal status.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

export function NewRoutePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    routeNumber: "",
    name: "",
    origin: "",
    destination: "",
    routeDate: "",
  });
  const mutation = useMutation({
    mutationFn: () =>
      createRoute({
        ...form,
        routeDate: new Date(form.routeDate).toISOString(),
        stops: [],
      }),
    onSuccess: (route) => navigate(`/routes/${route.id}`),
  });
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <Link to="/routes" className="text-sm font-semibold text-blue-600">
        ← Back to routes
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Create route</h1>
      <p className="mt-1 text-slate-500">
        Start a draft, then assign a driver and sequence deliveries.
      </p>
      {mutation.isError && (
        <div className="mt-4">
          <ErrorState message="The route could not be created. Check the fields and try again." />
        </div>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {(
          [
            ["routeNumber", "Route number"],
            ["name", "Route name"],
            ["origin", "Origin"],
            ["destination", "Destination"],
          ] as const
        ).map(([key, label]) => (
          <input
            key={key}
            className="rounded-lg border p-3"
            placeholder={label}
            value={form[key]}
            onChange={(event) =>
              setForm({ ...form, [key]: event.target.value })
            }
          />
        ))}
        <input
          type="date"
          className="rounded-lg border p-3"
          value={form.routeDate}
          onChange={(event) =>
            setForm({ ...form, routeDate: event.target.value })
          }
        />
      </div>
      <button
        className="mt-6 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white"
        onClick={() => mutation.mutate()}
        disabled={
          mutation.isPending || Object.values(form).some((value) => !value)
        }
      >
        {mutation.isPending ? "Creating…" : "Create draft route"}
      </button>
    </section>
  );
}
