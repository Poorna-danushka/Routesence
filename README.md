# RouteSense

RouteSense is a professional smart delivery and fleet management platform being implemented incrementally for a portfolio/university project.

## Technology stack

React, TypeScript, Vite, Tailwind CSS, Express, Prisma, PostgreSQL, Redis, Socket.IO, Zod, Docker Compose, ESLint, and Prettier.

## Architecture

The frontend communicates with a modular Node.js REST API and Socket.IO gateway. PostgreSQL is the source of truth; Redis supports transient infrastructure and high-frequency state. External integrations will be added in later phases.

## Prerequisites

Node.js 20+, npm 10+, and Docker Desktop.

## Environment setup

Copy `.env.example` to `.env`. Adjust values only for your local environment. `VITE_API_URL` is used by the frontend; backend variables are validated at startup.

## Docker setup

```bash
docker compose up -d
```

This starts PostgreSQL and Redis with persistent volumes and health checks.

## Development commands

```bash
npm install
npm run dev:backend
npm run dev:frontend
```

Quality checks:

```bash
npm run typecheck
npm run lint
npm run format:check
```

## Health endpoints

- `GET http://localhost:3000/api/v1/health`
- `GET http://localhost:3000/api/v1/health/ready`

## Project structure

```text
apps/frontend   React application
apps/backend    Express, Prisma, and Socket.IO service
packages/       Shared types and validation
docker/         Container-related assets
docs/           Project documentation
```

Phase 3 implements backend identity and access control. Phase 4 adds core
delivery management and lifecycle history. Phase 5 adds route management,
delivery sequencing, assignment eligibility, and live dashboard aggregates.
Phase 6 adds append-only live delivery tracking events and location pings,
protected tracking APIs, and a no-map tracking dashboard. See
[`docs/live-tracking.md`](docs/live-tracking.md) for the API and lifecycle
rules.
See
[`docs/backend-identity.md`](docs/backend-identity.md) for authentication,
RBAC, CRUD, migration, and seed details, and
[`docs/delivery-management.md`](docs/delivery-management.md) for the delivery
API and lifecycle rules, and [`docs/route-management.md`](docs/route-management.md)
for route APIs and sequencing rules.
