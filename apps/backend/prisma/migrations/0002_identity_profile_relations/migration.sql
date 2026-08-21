-- Reconcile Phase 2 identity tables with the Phase 3 singular-role model.
DO $$ BEGIN
  CREATE TYPE "CustomerStatus" AS ENUM ('ACTIVE', 'INACTIVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE "DriverAvailabilityStatus" AS ENUM ('AVAILABLE', 'UNAVAILABLE', 'ON_LEAVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE "VehicleStatus" AS ENUM ('AVAILABLE', 'IN_USE', 'MAINTENANCE', 'INACTIVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

INSERT INTO "Role" ("id", "name", "description", "createdAt", "updatedAt")
VALUES ('phase3-admin-role', 'ADMIN', 'Full platform access', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;

ALTER TABLE "User" ADD COLUMN "roleId" TEXT;
ALTER TABLE "Customer" ADD COLUMN "companyName" TEXT;
ALTER TABLE "Customer" ADD COLUMN "city" TEXT;
ALTER TABLE "Customer" ADD COLUMN "postalCode" TEXT;
ALTER TABLE "Customer" ADD COLUMN "country" TEXT;
ALTER TABLE "Customer" ADD COLUMN "userId" TEXT;
ALTER TABLE "Customer" ADD COLUMN "status_new" "CustomerStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "Driver" ADD COLUMN "availabilityStatus" "DriverAvailabilityStatus" NOT NULL DEFAULT 'AVAILABLE';
ALTER TABLE "Driver" ADD COLUMN "licenseExpiry" TIMESTAMP(3);
ALTER TABLE "Driver" ADD COLUMN "userId" TEXT;
ALTER TABLE "Vehicle" ADD COLUMN "driverId" TEXT;
ALTER TABLE "Vehicle" ADD COLUMN "registrationNumber" TEXT;
ALTER TABLE "Vehicle" ADD COLUMN "status_new" "VehicleStatus" NOT NULL DEFAULT 'AVAILABLE';

UPDATE "User" u SET "roleId" = ur."roleId"
FROM "UserRole" ur WHERE ur."userId" = u."id" AND u."roleId" IS NULL;
UPDATE "User" SET "roleId" = 'phase3-admin-role' WHERE "roleId" IS NULL;
UPDATE "Customer"
SET "companyName" = COALESCE("companyName", "name"),
    "userId" = COALESCE("userId", 'legacy-customer-' || "id"),
    "status_new" = CASE WHEN UPPER(COALESCE("status", 'ACTIVE')) = 'INACTIVE'
      THEN 'INACTIVE'::"CustomerStatus"
      ELSE 'ACTIVE'::"CustomerStatus" END;
UPDATE "Driver"
SET "userId" = COALESCE("userId", 'legacy-driver-' || "id"),
    "licenseExpiry" = COALESCE("licenseExpiry", CURRENT_TIMESTAMP + INTERVAL '1 year'),
    "availabilityStatus" = CASE WHEN UPPER(COALESCE("status", 'ACTIVE')) = 'INACTIVE'
      THEN 'UNAVAILABLE'::"DriverAvailabilityStatus"
      ELSE 'AVAILABLE'::"DriverAvailabilityStatus" END;
UPDATE "Vehicle"
SET "registrationNumber" = COALESCE("registrationNumber", "plateNumber"),
    "status_new" = CASE UPPER(COALESCE("status", 'AVAILABLE'))
      WHEN 'IN_USE' THEN 'IN_USE'::"VehicleStatus"
      WHEN 'MAINTENANCE' THEN 'MAINTENANCE'::"VehicleStatus"
      WHEN 'INACTIVE' THEN 'INACTIVE'::"VehicleStatus"
      ELSE 'AVAILABLE'::"VehicleStatus" END;

INSERT INTO "User" ("id", "email", "passwordHash", "firstName", "lastName",
  "isActive", "createdAt", "updatedAt", "roleId")
SELECT c."userId", 'legacy-customer-' || c."id" || '@routesense.local',
  '!legacy-disabled', COALESCE(c."companyName", 'Legacy'), 'Customer',
  false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'phase3-admin-role'
FROM "Customer" c
WHERE c."userId" LIKE 'legacy-customer-%'
  AND NOT EXISTS (SELECT 1 FROM "User" u WHERE u."id" = c."userId");
INSERT INTO "User" ("id", "email", "passwordHash", "firstName", "lastName",
  "isActive", "createdAt", "updatedAt", "roleId")
SELECT d."userId", 'legacy-driver-' || d."id" || '@routesense.local',
  '!legacy-disabled', COALESCE(d."firstName", 'Legacy'), COALESCE(d."lastName", 'Driver'),
  false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'phase3-admin-role'
FROM "Driver" d
WHERE d."userId" LIKE 'legacy-driver-%'
  AND NOT EXISTS (SELECT 1 FROM "User" u WHERE u."id" = d."userId");

ALTER TABLE "Customer" DROP COLUMN "name", DROP COLUMN "status";
ALTER TABLE "Customer" RENAME COLUMN "status_new" TO "status";
ALTER TABLE "Driver" DROP COLUMN "firstName", DROP COLUMN "lastName",
  DROP COLUMN "phone", DROP COLUMN "status";
ALTER TABLE "Vehicle" DROP COLUMN "plateNumber", DROP COLUMN "status";
ALTER TABLE "Vehicle" RENAME COLUMN "status_new" TO "status";

ALTER TABLE "UserRole" DROP CONSTRAINT "UserRole_userId_fkey";
ALTER TABLE "UserRole" DROP CONSTRAINT "UserRole_roleId_fkey";
DROP TABLE "UserRole";

CREATE INDEX "User_roleId_idx" ON "User"("roleId");
CREATE UNIQUE INDEX "Customer_userId_key" ON "Customer"("userId");
CREATE UNIQUE INDEX "Driver_userId_key" ON "Driver"("userId");
CREATE UNIQUE INDEX "Vehicle_registrationNumber_key" ON "Vehicle"("registrationNumber");

ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey"
  FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Driver" ADD CONSTRAINT "Driver_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_driverId_fkey"
  FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;
