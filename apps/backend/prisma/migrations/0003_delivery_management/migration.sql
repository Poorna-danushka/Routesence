DO $$ BEGIN
  CREATE TYPE "DeliveryStatus" AS ENUM (
    'PENDING',
    'ASSIGNED',
    'PICKED_UP',
    'IN_TRANSIT',
    'DELIVERED',
    'FAILED',
    'CANCELLED'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE "Delivery" (
  "id" TEXT NOT NULL,
  "referenceNumber" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "driverId" TEXT,
  "vehicleId" TEXT,
  "pickupAddress" TEXT NOT NULL,
  "deliveryAddress" TEXT NOT NULL,
  "recipientName" TEXT NOT NULL,
  "recipientPhone" TEXT,
  "packageDescription" TEXT,
  "packageWeight" DOUBLE PRECISION,
  "scheduledAt" TIMESTAMP(3),
  "notes" TEXT,
  "status" "DeliveryStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Delivery_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DeliveryStatusHistory" (
  "id" TEXT NOT NULL,
  "deliveryId" TEXT NOT NULL,
  "fromStatus" "DeliveryStatus",
  "toStatus" "DeliveryStatus" NOT NULL,
  "note" TEXT,
  "changedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeliveryStatusHistory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Delivery_referenceNumber_key"
  ON "Delivery"("referenceNumber");
CREATE INDEX "Delivery_status_idx" ON "Delivery"("status");
CREATE INDEX "Delivery_customerId_idx" ON "Delivery"("customerId");
CREATE INDEX "Delivery_driverId_idx" ON "Delivery"("driverId");
CREATE INDEX "Delivery_vehicleId_idx" ON "Delivery"("vehicleId");
CREATE INDEX "Delivery_scheduledAt_idx" ON "Delivery"("scheduledAt");
CREATE INDEX "DeliveryStatusHistory_deliveryId_createdAt_idx"
  ON "DeliveryStatusHistory"("deliveryId", "createdAt");
CREATE INDEX "DeliveryStatusHistory_changedById_idx"
  ON "DeliveryStatusHistory"("changedById");

ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_driverId_fkey"
  FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_vehicleId_fkey"
  FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DeliveryStatusHistory" ADD CONSTRAINT "DeliveryStatusHistory_deliveryId_fkey"
  FOREIGN KEY ("deliveryId") REFERENCES "Delivery"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeliveryStatusHistory" ADD CONSTRAINT "DeliveryStatusHistory_changedById_fkey"
  FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
