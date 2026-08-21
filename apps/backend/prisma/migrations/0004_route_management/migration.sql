CREATE TYPE "RouteStatus" AS ENUM ('DRAFT', 'PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE "RouteStopStatus" AS ENUM ('PENDING', 'ARRIVED', 'DELIVERED', 'FAILED', 'SKIPPED');

CREATE TABLE "Route" (
    "id" TEXT NOT NULL,
    "routeNumber" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "RouteStatus" NOT NULL DEFAULT 'DRAFT',
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "routeDate" TIMESTAMP(3) NOT NULL,
    "startTime" TIMESTAMP(3),
    "endTime" TIMESTAMP(3),
    "driverId" TEXT,
    "vehicleId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Route_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RouteStop" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "deliveryId" TEXT NOT NULL,
    "stopOrder" INTEGER NOT NULL,
    "status" "RouteStopStatus" NOT NULL DEFAULT 'PENDING',
    "eta" TIMESTAMP(3),
    "arrivedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RouteStop_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RouteStatusHistory" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "fromStatus" "RouteStatus",
    "toStatus" "RouteStatus" NOT NULL,
    "note" TEXT,
    "changedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RouteStatusHistory_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Delivery" ADD COLUMN "routeId" TEXT;
CREATE UNIQUE INDEX "Route_routeNumber_key" ON "Route"("routeNumber");
CREATE INDEX "Route_status_idx" ON "Route"("status");
CREATE INDEX "Route_routeDate_idx" ON "Route"("routeDate");
CREATE INDEX "Route_driverId_routeDate_idx" ON "Route"("driverId", "routeDate");
CREATE INDEX "Route_vehicleId_routeDate_idx" ON "Route"("vehicleId", "routeDate");
CREATE UNIQUE INDEX "RouteStop_deliveryId_key" ON "RouteStop"("deliveryId");
CREATE UNIQUE INDEX "RouteStop_routeId_stopOrder_key" ON "RouteStop"("routeId", "stopOrder");
CREATE INDEX "RouteStop_routeId_stopOrder_idx" ON "RouteStop"("routeId", "stopOrder");
CREATE INDEX "RouteStatusHistory_routeId_createdAt_idx" ON "RouteStatusHistory"("routeId", "createdAt");
CREATE INDEX "RouteStatusHistory_changedById_idx" ON "RouteStatusHistory"("changedById");
CREATE INDEX "Delivery_routeId_idx" ON "Delivery"("routeId");

ALTER TABLE "Route" ADD CONSTRAINT "Route_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Route" ADD CONSTRAINT "Route_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RouteStop" ADD CONSTRAINT "RouteStop_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RouteStop" ADD CONSTRAINT "RouteStop_deliveryId_fkey" FOREIGN KEY ("deliveryId") REFERENCES "Delivery"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RouteStatusHistory" ADD CONSTRAINT "RouteStatusHistory_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RouteStatusHistory" ADD CONSTRAINT "RouteStatusHistory_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE SET NULL ON UPDATE CASCADE;
