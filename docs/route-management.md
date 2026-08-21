# Route management

Phase 5 adds protected route planning under `/api/v1/routes` and the
`/routes` frontend experience.

## Route model

Routes have a unique route number, name, origin, destination, route date and
optional time window. A route can be `DRAFT`, `PLANNED`, `IN_PROGRESS`,
`COMPLETED`, or `CANCELLED`. Every status change is recorded in
`RouteStatusHistory` and also in the platform audit log.

Deliveries are attached through `RouteStop`. `stopOrder` is unique within a
route and starts at 1. Reordering is transactional, uses a temporary order
range to avoid unique-index collisions, and supports optimistic `version`
checks.

## Assignment rules

An assignment must include both a driver and vehicle. Drivers must belong to
an active user and be `AVAILABLE`; vehicles must be `AVAILABLE`. A vehicle
already associated with another driver cannot be assigned. Active routes cannot
share a driver or vehicle on the same route date. Assignment, status changes,
and stop changes use serializable transactions and optimistic version checks.

## API highlights

- `GET/POST /api/v1/routes`
- `GET/PATCH/DELETE /api/v1/routes/:id`
- `POST /api/v1/routes/:id/assign`
- `POST /api/v1/routes/:id/status`
- `POST /api/v1/routes/:id/stops/reorder`
- `POST /api/v1/routes/:id/stops/:stopId/status`
- `GET /api/v1/routes/:id/history`
- `GET /api/v1/dashboard/summary`

The seed adds `routes:read/create/update/delete/assign` permissions. Dispatcher
and driver roles receive route permissions appropriate to their existing role
definition; the admin role receives all seeded permissions.

Route stops progress through `PENDING -> ARRIVED -> DELIVERED`, with
`FAILED` and `SKIPPED` exception paths. Terminal stop states can only be
reopened through the explicitly supported retry transitions. A route cannot be
completed while any stop remains open.
