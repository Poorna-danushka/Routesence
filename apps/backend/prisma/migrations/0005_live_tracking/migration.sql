-- Live delivery tracking events and location pings.
CREATE TABLE "TrackingEvent" (
    "id" TEXT NOT NULL,
    "routeId" TEXT,
    "routeStopId" TEXT,
    "deliveryId" TEXT,
    "actorId" TEXT,
    "driverId" TEXT,
    "type" TEXT NOT NULL,
    "note" TEXT,
    "metadata" JSONB,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TrackingEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LocationPing" (
    "id" TEXT NOT NULL,
    "routeId" TEXT,
    "routeStopId" TEXT,
    "deliveryId" TEXT,
    "actorId" TEXT,
    "driverId" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "accuracyMeters" DOUBLE PRECISION,
    "source" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LocationPing_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TrackingEvent_routeId_occurredAt_idx" ON "TrackingEvent"("routeId", "occurredAt");
CREATE INDEX "TrackingEvent_deliveryId_occurredAt_idx" ON "TrackingEvent"("deliveryId", "occurredAt");
CREATE INDEX "TrackingEvent_routeStopId_occurredAt_idx" ON "TrackingEvent"("routeStopId", "occurredAt");
CREATE INDEX "TrackingEvent_actorId_idx" ON "TrackingEvent"("actorId");
CREATE INDEX "TrackingEvent_driverId_occurredAt_idx" ON "TrackingEvent"("driverId", "occurredAt");
CREATE INDEX "TrackingEvent_occurredAt_idx" ON "TrackingEvent"("occurredAt");
CREATE INDEX "LocationPing_routeId_recordedAt_idx" ON "LocationPing"("routeId", "recordedAt");
CREATE INDEX "LocationPing_deliveryId_recordedAt_idx" ON "LocationPing"("deliveryId", "recordedAt");
CREATE INDEX "LocationPing_routeStopId_recordedAt_idx" ON "LocationPing"("routeStopId", "recordedAt");
CREATE INDEX "LocationPing_actorId_idx" ON "LocationPing"("actorId");
CREATE INDEX "LocationPing_driverId_recordedAt_idx" ON "LocationPing"("driverId", "recordedAt");
CREATE INDEX "LocationPing_recordedAt_idx" ON "LocationPing"("recordedAt");

ALTER TABLE "TrackingEvent" ADD CONSTRAINT "TrackingEvent_routeId_fkey"
  FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrackingEvent" ADD CONSTRAINT "TrackingEvent_routeStopId_fkey"
  FOREIGN KEY ("routeStopId") REFERENCES "RouteStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrackingEvent" ADD CONSTRAINT "TrackingEvent_deliveryId_fkey"
  FOREIGN KEY ("deliveryId") REFERENCES "Delivery"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrackingEvent" ADD CONSTRAINT "TrackingEvent_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TrackingEvent" ADD CONSTRAINT "TrackingEvent_driverId_fkey"
  FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LocationPing" ADD CONSTRAINT "LocationPing_routeId_fkey"
  FOREIGN KEY ("routeId") REFERENCES "Route"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LocationPing" ADD CONSTRAINT "LocationPing_routeStopId_fkey"
  FOREIGN KEY ("routeStopId") REFERENCES "RouteStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LocationPing" ADD CONSTRAINT "LocationPing_deliveryId_fkey"
  FOREIGN KEY ("deliveryId") REFERENCES "Delivery"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LocationPing" ADD CONSTRAINT "LocationPing_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LocationPing" ADD CONSTRAINT "LocationPing_driverId_fkey"
  FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;
