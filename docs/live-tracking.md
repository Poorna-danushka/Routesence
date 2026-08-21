# Live delivery tracking

RouteSense stores append-only tracking events and location pings in PostgreSQL.
This phase deliberately does not include maps, GPS hardware, OSRM, WebSockets,
ETA calculation, optimization, or analytics beyond dashboard freshness counts.

## API

All endpoints require a bearer token and the `tracking:read` or
`tracking:create` permission:

- `GET|POST /api/v1/routes/:id/tracking/events`
- `GET /api/v1/routes/:id/tracking/locations`
- `GET|POST /api/v1/routes/:id/tracking/location`
- `GET|POST /api/v1/deliveries/:id/tracking/events`
- `GET /api/v1/deliveries/:id/tracking/locations`
- `GET|POST /api/v1/deliveries/:id/tracking/location`

Event bodies contain `type` (`STATUS_UPDATE`, `ARRIVED`, `DEPARTED`, or
`NOTE`), optional `routeStopId`, `deliveryId`, `note`, `metadata`, and
`occurredAt`. Location bodies contain `latitude`, `longitude`, optional
`accuracyMeters`, `source`, `recordedAt`, and `routeStopId`/`deliveryId`.
Coordinates are validated before persistence.

Read operations include terminal entities. Mutations require planned or
in-progress routes and assigned, picked-up, or in-transit deliveries; completed
and cancelled entities are rejected. Stops and deliveries must belong to the
route in the URL. Every mutation records the authenticated actor and an audit
log entry. Drivers can only submit tracking for their assigned route or
delivery.

`/tracking` in the frontend shows active routes and real event/location data.
It intentionally renders coordinates and timestamps instead of a map.
