import { DeliveryStatus, Prisma, RouteStatus } from "@prisma/client";
import { HttpError } from "../../common/http-error.js";
import { prisma } from "../../config/database.js";
import {
  assertDeliveryTrackingWritable,
  assertRouteTrackingWritable,
  validateCoordinates,
  type TrackingEventType,
} from "./rules.js";

const actorSelect = {
  id: true,
  firstName: true,
  lastName: true,
} as const;
const driverSelect = {
  id: true,
  licenseNumber: true,
  user: { select: actorSelect },
} as const;
const eventInclude = {
  actor: { select: actorSelect },
  driver: { select: driverSelect },
  routeStop: { select: { id: true, stopOrder: true, deliveryId: true } },
} as const;
const locationInclude = {
  actor: { select: actorSelect },
  driver: { select: driverSelect },
  routeStop: { select: { id: true, stopOrder: true, deliveryId: true } },
} as const;

const notFound = (name: string): never => {
  throw new HttpError(404, "NOT_FOUND", `${name} not found`);
};
const conflict = (code: string, message: string): never => {
  throw new HttpError(409, code, message);
};

type TargetInput = {
  routeId?: string;
  deliveryId?: string;
  routeStopId?: string;
};

type Target = {
  routeId: string | null;
  deliveryId: string | null;
  routeStopId: string | null;
  driverId: string | null;
  routeStatus?: RouteStatus;
  deliveryStatus?: DeliveryStatus;
};

async function resolveTarget(
  tx: Prisma.TransactionClient,
  actorId: string,
  target: TargetInput,
  mutation: boolean,
): Promise<Target> {
  const actorDriver = await tx.driver.findUnique({
    where: { userId: actorId },
    select: { id: true },
  });
  const route = target.routeId
    ? await tx.route.findUnique({
        where: { id: target.routeId },
        select: { id: true, status: true, driverId: true },
      })
    : null;
  if (target.routeId && !route) return notFound("Route");

  const delivery = target.deliveryId
    ? await tx.delivery.findUnique({
        where: { id: target.deliveryId },
        select: { id: true, routeId: true, driverId: true, status: true },
      })
    : null;
  if (target.deliveryId && !delivery) return notFound("Delivery");

  if (route && mutation) assertRouteTrackingWritable(route.status);
  if (delivery && mutation) assertDeliveryTrackingWritable(delivery.status);
  if (route && delivery && delivery.routeId !== route.id) {
    conflict(
      "TRACKING_RELATIONSHIP_MISMATCH",
      "The delivery does not belong to this route",
    );
  }

  let routeStop = null;
  if (target.routeStopId) {
    routeStop = await tx.routeStop.findUnique({
      where: { id: target.routeStopId },
      select: {
        id: true,
        routeId: true,
        deliveryId: true,
        delivery: { select: { status: true, driverId: true } },
      },
    });
    if (!routeStop) return notFound("Route stop");
    if (route && routeStop.routeId !== route.id) {
      conflict(
        "TRACKING_RELATIONSHIP_MISMATCH",
        "The stop does not belong to this route",
      );
    }
    if (delivery && routeStop.deliveryId !== delivery.id) {
      conflict(
        "TRACKING_RELATIONSHIP_MISMATCH",
        "The stop does not belong to this delivery",
      );
    }
    if (mutation) assertDeliveryTrackingWritable(routeStop.delivery.status);
  }
  const routeId = route?.id ?? delivery?.routeId ?? routeStop?.routeId ?? null;
  const deliveryId =
    delivery?.id ?? routeStop?.deliveryId ?? target.deliveryId ?? null;
  const driverId =
    route?.driverId ??
    delivery?.driverId ??
    routeStop?.delivery.driverId ??
    null;
  if (!route && routeId && mutation) {
    const relatedRoute = await tx.route.findUnique({
      where: { id: routeId },
      select: { status: true },
    });
    if (relatedRoute) assertRouteTrackingWritable(relatedRoute.status);
  }
  if (actorDriver && driverId && actorDriver.id !== driverId) {
    conflict(
      "ACTOR_NOT_ASSIGNED",
      "A driver can only submit tracking for an assigned route or delivery",
    );
  }
  return {
    routeId,
    deliveryId,
    routeStopId: routeStop?.id ?? null,
    driverId: actorDriver?.id ?? driverId,
    routeStatus: route?.status,
    deliveryStatus: delivery?.status,
  };
}

async function resolveForRead(
  target: TargetInput,
): Promise<{ routeId?: string; deliveryId?: string }> {
  if (!target.routeId && !target.deliveryId) {
    throw new HttpError(
      400,
      "TRACKING_TARGET_REQUIRED",
      "A route or delivery is required",
    );
  }
  return {
    ...(target.routeId ? { routeId: target.routeId } : {}),
    ...(target.deliveryId ? { deliveryId: target.deliveryId } : {}),
  };
}

export async function createEvent(
  target: TargetInput,
  actorId: string,
  data: {
    type: TrackingEventType;
    routeStopId?: string;
    deliveryId?: string;
    note?: string;
    metadata?: Record<string, unknown>;
    occurredAt?: Date;
  },
) {
  return prisma.$transaction(
    async (tx) => {
      const resolved = await resolveTarget(
        tx,
        actorId,
        {
          ...target,
          routeStopId: data.routeStopId ?? target.routeStopId,
          deliveryId: data.deliveryId ?? target.deliveryId,
        },
        true,
      );
      return tx.trackingEvent.create({
        data: {
          routeId: resolved.routeId,
          deliveryId: resolved.deliveryId,
          routeStopId: resolved.routeStopId,
          actorId,
          driverId: resolved.driverId,
          type: data.type,
          note: data.note,
          metadata: data.metadata as Prisma.InputJsonValue | undefined,
          occurredAt: data.occurredAt,
        },
        include: eventInclude,
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function createLocation(
  target: TargetInput,
  actorId: string,
  data: {
    routeStopId?: string;
    deliveryId?: string;
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    source: string;
    recordedAt?: Date;
  },
) {
  validateCoordinates(data.latitude, data.longitude);
  return prisma.$transaction(
    async (tx) => {
      const resolved = await resolveTarget(
        tx,
        actorId,
        {
          ...target,
          routeStopId: data.routeStopId ?? target.routeStopId,
          deliveryId: data.deliveryId ?? target.deliveryId,
        },
        true,
      );
      return tx.locationPing.create({
        data: {
          routeId: resolved.routeId,
          deliveryId: resolved.deliveryId,
          routeStopId: resolved.routeStopId,
          actorId,
          driverId: resolved.driverId,
          latitude: data.latitude,
          longitude: data.longitude,
          accuracyMeters: data.accuracyMeters,
          source: data.source,
          recordedAt: data.recordedAt,
        },
        include: locationInclude,
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function listEvents(target: TargetInput, limit = 50) {
  const where = await resolveForRead(target);
  if (where.routeId) {
    const route = await prisma.route.findUnique({
      where: { id: where.routeId },
      select: { id: true },
    });
    if (!route) return notFound("Route");
  } else if (where.deliveryId) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: where.deliveryId },
      select: { id: true },
    });
    if (!delivery) return notFound("Delivery");
  }
  return prisma.trackingEvent.findMany({
    where,
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    take: limit,
    include: eventInclude,
  });
}

export async function listLocations(target: TargetInput, limit = 50) {
  const where = await resolveForRead(target);
  if (where.routeId) {
    const route = await prisma.route.findUnique({
      where: { id: where.routeId },
      select: { id: true },
    });
    if (!route) return notFound("Route");
  } else if (where.deliveryId) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: where.deliveryId },
      select: { id: true },
    });
    if (!delivery) return notFound("Delivery");
  }
  return prisma.locationPing.findMany({
    where,
    orderBy: [{ recordedAt: "desc" }, { createdAt: "desc" }],
    take: limit,
    include: locationInclude,
  });
}

export async function latestLocation(target: TargetInput) {
  const where = await resolveForRead(target);
  if (where.routeId) {
    const route = await prisma.route.findUnique({
      where: { id: where.routeId },
      select: { id: true },
    });
    if (!route) return notFound("Route");
  } else if (where.deliveryId) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: where.deliveryId },
      select: { id: true },
    });
    if (!delivery) return notFound("Delivery");
  }
  const location = await prisma.locationPing.findFirst({
    where,
    orderBy: [{ recordedAt: "desc" }, { createdAt: "desc" }],
    include: locationInclude,
  });
  return location;
}
