# Phase 4 delivery management

Phase 4 adds the core delivery domain without route planning, live tracking,
OSRM, Cloudinary, notifications, or analytics.

## Delivery lifecycle

New deliveries start in `PENDING`. Valid transitions are:

```text
PENDING -> ASSIGNED | CANCELLED
ASSIGNED -> PICKED_UP | PENDING | CANCELLED
PICKED_UP -> IN_TRANSIT | FAILED
IN_TRANSIT -> DELIVERED | FAILED
FAILED -> PENDING | CANCELLED
```

`DELIVERED` and `CANCELLED` are terminal states. Every creation and status
transition writes a `DeliveryStatusHistory` row with the actor, timestamp, and
optional note. Invalid transitions return `409 INVALID_DELIVERY_TRANSITION`.

## API

Protected endpoints are available under `/api/v1`:

- `GET /deliveries` supports `page`, `limit`, `status`, `customerId`,
  `driverId`, and `search`.
- `GET /deliveries/:id`
- `POST /deliveries`
- `PATCH /deliveries/:id`
- `DELETE /deliveries/:id`
- `POST` or `PATCH /deliveries/:id/status` with `{ "status", "note" }`
- `GET /deliveries/:id/history`

Bodies, query strings, and IDs are validated with Zod. Delivery endpoints
require `deliveries:read`, `deliveries:create`, `deliveries:update`, or
`deliveries:delete` as appropriate. Changes are also written to `AuditLog`.

Apply the migration and refresh the generated Prisma client before running the
backend:

```bash
npm run prisma:generate --workspace=@smart-logistics/backend
npm run prisma:deploy --workspace=@smart-logistics/backend
npm run prisma:seed --workspace=@smart-logistics/backend
```
