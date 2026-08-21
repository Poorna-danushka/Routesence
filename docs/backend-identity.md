# Phase 3 backend identity and access

The backend exposes identity, authentication, and RBAC under `/api/v1`.

## Authentication

- `POST /auth/login` accepts `{ "email", "password" }`.
- `POST /auth/refresh` accepts a refresh token and rotates it. Reuse of a revoked
  token is rejected.
- `POST /auth/logout` revokes the supplied refresh token.
- `GET /auth/me` returns the authenticated user without password or token data.
- Protected endpoints use `Authorization: Bearer <access-token>`.

Access tokens are short-lived JWTs. Refresh tokens are random opaque values;
only their SHA-256 hashes are stored in PostgreSQL.

## RBAC and resources

Permissions use `resource:action` names. The seed creates `ADMIN`, `DISPATCHER`, `DRIVER`, and `CUSTOMER` roles with
different CRUD permission sets. Every write is recorded in `AuditLog`.

CRUD endpoints are:

`/users`, `/customers`, `/drivers`, `/vehicles`, `/roles`, `/permissions`, and
`/audit-logs`.

All request bodies and route parameters are validated with Zod. Responses never
include password hashes, refresh-token hashes, or other credential material.

## Database

The backend runtime reads the repository root `.env`; Prisma CLI commands read
`apps/backend/.env`. Copy the corresponding `.env.example` file(s) before
running database commands.

```bash
npm run prisma:generate --workspace=@smart-logistics/backend
npm run prisma:deploy --workspace=@smart-logistics/backend
npm run prisma:seed --workspace=@smart-logistics/backend
```

Set `DEV_ADMIN_EMAIL` and `DEV_ADMIN_PASSWORD` before seeding. For the local
development setup, use `admin@routesense.local` and `ChangeMe123!`. These are
development-only credentials and must be replaced outside local development.
