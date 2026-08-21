import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRouteLocation,
  createRouteTrackingEvent,
  dashboardSummary,
  routeDetail,
  routeLatestLocation,
  routeTrackingEvents,
  routeTrackingLocations,
  routeList,
  type RouteStatus,
} from "../services/api";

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

function ErrorState() {
  return (
    <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
      Tracking data is unavailable right now. Please try again.
    </p>
  );
}

export function TrackingPage() {
  const summary = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: dashboardSummary,
  });
  const routes = useQuery({
    queryKey: ["tracking-routes"],
    queryFn: () => routeList({ limit: 100 }),
  });
  const active = (routes.data ?? []).filter((route) =>
    ["PLANNED", "IN_PROGRESS"].includes(route.status),
  );
  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
          RouteSense operations
        </p>
        <h1 className="mt-2 text-3xl font-bold">Live delivery tracking</h1>
        <p className="mt-1 text-slate-500">
          Review route events and the latest reported location. No map or
          inferred position is shown.
        </p>
      </div>
      {summary.data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Active routes", summary.data.tracking.activeRoutes],
            ["In-progress routes", summary.data.tracking.inProgressRoutes],
            ["Stale routes", summary.data.tracking.staleRoutes],
            [
              "Last tracking update",
              summary.data.tracking.lastUpdate
                ? new Date(summary.data.tracking.lastUpdate).toLocaleString()
                : "None",
            ],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </div>
      )}
      {routes.isError || summary.isError ? <ErrorState /> : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {active.map((route) => (
          <Link
            key={route.id}
            to={`/tracking/routes/${route.id}`}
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
            <p className="mt-4 text-sm text-slate-500">
              Driver:{" "}
              <span className="font-semibold text-slate-700">
                {route.driver?.user
                  ? `${route.driver.user.firstName} ${route.driver.user.lastName}`
                  : "Unassigned"}
              </span>
            </p>
          </Link>
        ))}
      </div>
      {!routes.isLoading && active.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center text-slate-500">
          No planned or in-progress routes are available for tracking.
        </div>
      )}
    </section>
  );
}

export function TrackingRoutePage() {
  const { id } = useParams();
  const client = useQueryClient();
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [accuracy, setAccuracy] = useState("");
  const [eventType, setEventType] = useState("STATUS_UPDATE");
  const [note, setNote] = useState("");
  const route = useQuery({
    queryKey: ["tracking-route", id],
    queryFn: () => routeDetail(id!),
    enabled: Boolean(id),
  });
  const location = useQuery({
    queryKey: ["route-latest-location", id],
    queryFn: () => routeLatestLocation(id!),
    enabled: Boolean(id),
  });
  const locations = useQuery({
    queryKey: ["route-tracking-locations", id],
    queryFn: () => routeTrackingLocations(id!),
    enabled: Boolean(id),
  });
  const events = useQuery({
    queryKey: ["route-tracking-events", id],
    queryFn: () => routeTrackingEvents(id!),
    enabled: Boolean(id),
  });
  const invalidate = () => {
    void client.invalidateQueries({ queryKey: ["route-latest-location", id] });
    void client.invalidateQueries({
      queryKey: ["route-tracking-locations", id],
    });
    void client.invalidateQueries({ queryKey: ["route-tracking-events", id] });
    void client.invalidateQueries({ queryKey: ["dashboard-summary"] });
  };
  const addLocation = useMutation({
    mutationFn: () =>
      createRouteLocation(id!, {
        latitude: Number(latitude),
        longitude: Number(longitude),
        ...(accuracy ? { accuracyMeters: Number(accuracy) } : {}),
      }),
    onSuccess: () => {
      setLatitude("");
      setLongitude("");
      setAccuracy("");
      invalidate();
    },
  });
  const addEvent = useMutation({
    mutationFn: () =>
      createRouteTrackingEvent(id!, {
        type: eventType,
        ...(note ? { note } : {}),
      }),
    onSuccess: () => {
      setNote("");
      invalidate();
    },
  });
  if (route.isLoading)
    return <p className="text-slate-500">Loading tracking…</p>;
  if (route.isError || !route.data) return <ErrorState />;
  const currentStop = route.data.stops?.find(
    (stop) => !["DELIVERED", "FAILED", "SKIPPED"].includes(stop.status),
  );
  const latest = location.data;
  return (
    <section className="space-y-6">
      <Link to="/tracking" className="text-sm font-semibold text-blue-600">
        ← Back to tracking
      </Link>
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-sm text-blue-600">
              {route.data.routeNumber}
            </p>
            <h1 className="mt-1 text-3xl font-bold">{route.data.name}</h1>
            <p className="mt-3 text-slate-600">
              {route.data.origin} → {route.data.destination}
            </p>
          </div>
          <span className={badge(route.data.status)}>
            {route.data.status.replace("_", " ")}
          </span>
        </div>
        <div className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-4">
          <div>
            <p className="text-sm text-slate-500">Driver</p>
            <p className="font-semibold">
              {route.data.driver?.user
                ? `${route.data.driver.user.firstName} ${route.data.driver.user.lastName}`
                : "Unassigned"}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Vehicle</p>
            <p className="font-semibold">
              {route.data.vehicle?.registrationNumber ?? "Unassigned"}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Progress</p>
            <p className="font-semibold">
              {route.data.stops?.filter((stop) =>
                ["DELIVERED", "SKIPPED"].includes(stop.status),
              ).length ?? 0}{" "}
              / {route.data.stops?.length ?? 0} stops
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Current stop</p>
            <p className="font-semibold">
              {currentStop
                ? `#${currentStop.stopOrder} · ${currentStop.delivery.referenceNumber}`
                : "None"}
            </p>
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold">Latest location</h2>
            {latest ? (
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-slate-500">Latitude</dt>
                  <dd className="font-mono font-semibold">{latest.latitude}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Longitude</dt>
                  <dd className="font-mono font-semibold">
                    {latest.longitude}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Timestamp</dt>
                  <dd className="font-semibold">
                    {new Date(latest.recordedAt).toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Accuracy</dt>
                  <dd className="font-semibold">
                    {latest.accuracyMeters == null
                      ? "Not reported"
                      : `${latest.accuracyMeters} m`}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Source</dt>
                  <dd className="font-semibold">{latest.source}</dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No location has been reported.
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold">Report location</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                className="rounded-lg border p-3"
                placeholder="Latitude"
                value={latitude}
                onChange={(event) => setLatitude(event.target.value)}
              />
              <input
                className="rounded-lg border p-3"
                placeholder="Longitude"
                value={longitude}
                onChange={(event) => setLongitude(event.target.value)}
              />
              <input
                className="rounded-lg border p-3"
                placeholder="Accuracy (m)"
                value={accuracy}
                onChange={(event) => setAccuracy(event.target.value)}
              />
            </div>
            <button
              className="mt-3 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
              disabled={
                !latitude ||
                !longitude ||
                addLocation.isPending ||
                route.data.status === ("COMPLETED" as RouteStatus) ||
                route.data.status === "CANCELLED"
              }
              onClick={() => addLocation.mutate()}
            >
              {addLocation.isPending ? "Saving…" : "Save location ping"}
            </button>
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold">Record event</h2>
            <div className="mt-4 flex gap-3">
              <select
                className="rounded-lg border p-3"
                value={eventType}
                onChange={(event) => setEventType(event.target.value)}
              >
                <option>STATUS_UPDATE</option>
                <option>ARRIVED</option>
                <option>DEPARTED</option>
                <option>NOTE</option>
              </select>
              <input
                className="min-w-0 flex-1 rounded-lg border p-3"
                placeholder="Optional note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
            <button
              className="mt-3 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
              disabled={
                addEvent.isPending ||
                ["COMPLETED", "CANCELLED"].includes(route.data.status)
              }
              onClick={() => addEvent.mutate()}
            >
              {addEvent.isPending ? "Saving…" : "Record event"}
            </button>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold">Recent events</h2>
            <ol className="mt-4 space-y-3">
              {(events.data ?? []).map((event) => (
                <li key={event.id} className="border-b pb-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-semibold">
                      {event.type.replace("_", " ")}
                    </span>
                    <time className="text-slate-500">
                      {new Date(event.occurredAt).toLocaleString()}
                    </time>
                  </div>
                  {event.note && (
                    <p className="mt-1 text-slate-600">{event.note}</p>
                  )}
                </li>
              ))}
            </ol>
            {events.data?.length === 0 && (
              <p className="mt-4 text-sm text-slate-500">
                No tracking events yet.
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold">Location history</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="p-2">Recorded</th>
                <th className="p-2">Latitude</th>
                <th className="p-2">Longitude</th>
                <th className="p-2">Accuracy</th>
                <th className="p-2">Source</th>
              </tr>
            </thead>
            <tbody>
              {(locations.data ?? []).map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="p-2">
                    {new Date(item.recordedAt).toLocaleString()}
                  </td>
                  <td className="p-2 font-mono">{item.latitude}</td>
                  <td className="p-2 font-mono">{item.longitude}</td>
                  <td className="p-2">
                    {item.accuracyMeters == null
                      ? "—"
                      : `${item.accuracyMeters} m`}
                  </td>
                  <td className="p-2">{item.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
