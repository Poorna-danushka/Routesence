import {
  DeliveryStatus,
  DriverAvailabilityStatus,
  Prisma,
  RouteStatus,
  RouteStopStatus,
  VehicleStatus,
} from "@prisma/client";
import { HttpError } from "../../common/http-error.js";
import { prisma } from "../../config/database.js";
import { canTransitionRoute, canTransitionStop } from "./rules.js";

const driverSelect = {
  id: true,
  licenseNumber: true,
  availabilityStatus: true,
  user: {
    select: { id: true, firstName: true, lastName: true, isActive: true },
  },
} as const;
const vehicleSelect = {
  id: true,
  registrationNumber: true,
  type: true,
  capacity: true,
  status: true,
  driverId: true,
} as const;
const include = {
  driver: { select: driverSelect },
  vehicle: { select: vehicleSelect },
  stops: {
    orderBy: { stopOrder: "asc" as const },
    include: {
      delivery: {
        select: {
          id: true,
          referenceNumber: true,
          deliveryAddress: true,
          recipientName: true,
          status: true,
          scheduledAt: true,
        },
      },
    },
  },
  statusHistory: {
    orderBy: { createdAt: "desc" as const },
    include: {
      changedBy: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
    },
  },
} as const;

const notFound = (name: string): never => {
  throw new HttpError(404, "NOT_FOUND", `${name} not found`);
};
const conflict = (code: string, message: string): never => {
  throw new HttpError(409, code, message);
};
const dateOnly = (value: Date) =>
  new Date(value.getFullYear(), value.getMonth(), value.getDate());
const nextDate = (value: Date) =>
  new Date(value.getFullYear(), value.getMonth(), value.getDate() + 1);

type StopInput = { deliveryId: string; stopOrder: number };
type RouteInput = {
  routeNumber: string;
  name: string;
  origin: string;
  destination: string;
  routeDate: Date;
  startTime?: Date;
  endTime?: Date;
  driverId?: string | null;
  vehicleId?: string | null;
  stops: StopInput[];
};

function routeWhereForConflicts(
  routeDate: Date,
  driverId: string | null | undefined,
  vehicleId: string | null | undefined,
  excludeId?: string,
): Prisma.RouteWhereInput {
  return {
    routeDate: { gte: dateOnly(routeDate), lt: nextDate(routeDate) },
    status: { notIn: [RouteStatus.COMPLETED, RouteStatus.CANCELLED] },
    ...(excludeId ? { id: { not: excludeId } } : {}),
    OR: [
      ...(driverId ? [{ driverId }] : []),
      ...(vehicleId ? [{ vehicleId }] : []),
    ],
  };
}

async function validateAssignment(
  tx: Prisma.TransactionClient,
  routeDate: Date,
  driverId: string | null | undefined,
  vehicleId: string | null | undefined,
  excludeId?: string,
) {
  if ((driverId && !vehicleId) || (!driverId && vehicleId)) {
    conflict(
      "INCOMPLETE_ASSIGNMENT",
      "A route must be assigned to both a driver and a vehicle",
    );
  }
  if (!driverId || !vehicleId) return;
  const [driver, vehicle, conflictingRoute] = await Promise.all([
    tx.driver.findUnique({
      where: { id: driverId },
      select: driverSelect,
    }),
    tx.vehicle.findUnique({
      where: { id: vehicleId },
      select: vehicleSelect,
    }),
    tx.route.findFirst({
      where: routeWhereForConflicts(routeDate, driverId, vehicleId, excludeId),
      select: { id: true, routeNumber: true },
    }),
  ]);
  if (
    !driver ||
    driver.availabilityStatus !== DriverAvailabilityStatus.AVAILABLE ||
    !driver.user?.isActive
  ) {
    conflict("DRIVER_UNAVAILABLE", "The driver is not active and available");
  }
  if (!vehicle) {
    throw new HttpError(
      409,
      "VEHICLE_UNAVAILABLE",
      "The vehicle is not active and available",
    );
  }
  if (vehicle.status !== VehicleStatus.AVAILABLE) {
    conflict("VEHICLE_UNAVAILABLE", "The vehicle is not active and available");
  }
  if (vehicle.driverId && vehicle.driverId !== driverId) {
    conflict(
      "VEHICLE_DRIVER_MISMATCH",
      "The vehicle belongs to another driver",
    );
  }
  if (conflictingRoute) {
    conflict(
      "ASSIGNMENT_CONFLICT",
      `The driver or vehicle is already assigned to ${conflictingRoute.routeNumber} on this route date`,
    );
  }
}

async function validateStops(
  tx: Prisma.TransactionClient,
  stops: StopInput[],
  routeId?: string,
) {
  const deliveries = await tx.delivery.findMany({
    where: { id: { in: stops.map((stop) => stop.deliveryId) } },
    select: { id: true, routeId: true, status: true },
  });
  if (deliveries.length !== stops.length) notFound("Delivery");
  for (const delivery of deliveries) {
    if (delivery.routeId && delivery.routeId !== routeId) {
      conflict(
        "DELIVERY_ALREADY_ROUTED",
        "One or more deliveries already belong to another route",
      );
    }
    if (["DELIVERED", "CANCELLED"].includes(delivery.status)) {
      conflict(
        "DELIVERY_NOT_ROUTABLE",
        "Delivered or cancelled deliveries cannot be routed",
      );
    }
  }
}

export async function listRoutes(
  page: number,
  limit: number,
  filters: {
    status?: RouteStatus;
    driverId?: string;
    vehicleId?: string;
    routeDate?: Date;
    search?: string;
  } = {},
) {
  const where: Prisma.RouteWhereInput = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.driverId ? { driverId: filters.driverId } : {}),
    ...(filters.vehicleId ? { vehicleId: filters.vehicleId } : {}),
    ...(filters.routeDate
      ? {
          routeDate: {
            gte: dateOnly(filters.routeDate),
            lt: nextDate(filters.routeDate),
          },
        }
      : {}),
    ...(filters.search
      ? {
          OR: [
            { routeNumber: { contains: filters.search, mode: "insensitive" } },
            { name: { contains: filters.search, mode: "insensitive" } },
            { origin: { contains: filters.search, mode: "insensitive" } },
            { destination: { contains: filters.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  return prisma.route.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    include: {
      driver: { select: driverSelect },
      vehicle: { select: vehicleSelect },
      _count: { select: { stops: true } },
    },
    orderBy: [{ routeDate: "desc" }, { createdAt: "desc" }],
  });
}

export async function getRoute(id: string) {
  return (
    (await prisma.route.findUnique({ where: { id }, include })) ??
    notFound("Route")
  );
}

export async function createRoute(data: RouteInput, actorId: string) {
  return prisma.$transaction(
    async (tx) => {
      const routeDate = dateOnly(data.routeDate);
      await validateAssignment(tx, routeDate, data.driverId, data.vehicleId);
      await validateStops(tx, data.stops);
      const route = await tx.route.create({
        data: {
          routeNumber: data.routeNumber,
          name: data.name,
          origin: data.origin,
          destination: data.destination,
          routeDate,
          startTime: data.startTime,
          endTime: data.endTime,
          driverId: data.driverId,
          vehicleId: data.vehicleId,
          stops: {
            create: data.stops.map((stop) => ({
              deliveryId: stop.deliveryId,
              stopOrder: stop.stopOrder,
            })),
          },
          statusHistory: {
            create: {
              toStatus: RouteStatus.DRAFT,
              note: "Route created",
              changedById: actorId,
            },
          },
        },
        include,
      });
      if (data.stops.length) {
        await tx.delivery.updateMany({
          where: { id: { in: data.stops.map((stop) => stop.deliveryId) } },
          data: {
            routeId: route.id,
            ...(data.driverId ? { driverId: data.driverId } : {}),
            ...(data.vehicleId ? { vehicleId: data.vehicleId } : {}),
          },
        });
      }
      return route;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function updateRoute(
  id: string,
  data: Partial<Omit<RouteInput, "stops">> & {
    stops?: StopInput[];
    expectedVersion?: number;
  },
) {
  return prisma.$transaction(
    async (tx) => {
      const current = await tx.route.findUnique({ where: { id } });
      if (!current) return notFound("Route");
      if (
        data.expectedVersion !== undefined &&
        data.expectedVersion !== current.version
      ) {
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      }
      const routeDate = dateOnly(data.routeDate ?? current.routeDate);
      const driverId =
        data.driverId !== undefined ? data.driverId : current.driverId;
      const vehicleId =
        data.vehicleId !== undefined ? data.vehicleId : current.vehicleId;
      await validateAssignment(tx, routeDate, driverId, vehicleId, id);
      if (data.stops) await validateStops(tx, data.stops, id);
      const updateData: Prisma.RouteUpdateInput = {
        ...(data.routeNumber !== undefined
          ? { routeNumber: data.routeNumber }
          : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.origin !== undefined ? { origin: data.origin } : {}),
        ...(data.destination !== undefined
          ? { destination: data.destination }
          : {}),
        ...(data.routeDate !== undefined ? { routeDate } : {}),
        ...(data.startTime !== undefined ? { startTime: data.startTime } : {}),
        ...(data.endTime !== undefined ? { endTime: data.endTime } : {}),
        ...(data.driverId !== undefined
          ? {
              driver: data.driverId
                ? { connect: { id: data.driverId } }
                : { disconnect: true },
            }
          : {}),
        ...(data.vehicleId !== undefined
          ? {
              vehicle: data.vehicleId
                ? { connect: { id: data.vehicleId } }
                : { disconnect: true },
            }
          : {}),
        version: { increment: 1 },
      };
      if (data.stops) {
        await tx.routeStop.deleteMany({ where: { routeId: id } });
        await tx.routeStop.createMany({
          data: data.stops.map((stop) => ({ ...stop, routeId: id })),
        });
        await tx.delivery.updateMany({
          where: { routeId: id },
          data: { routeId: null, driverId: null, vehicleId: null },
        });
        await tx.delivery.updateMany({
          where: { id: { in: data.stops.map((stop) => stop.deliveryId) } },
          data: {
            routeId: id,
            driverId,
            vehicleId,
          },
        });
      }
      const changed = await tx.route.updateMany({
        where: {
          id,
          ...(data.expectedVersion !== undefined
            ? { version: data.expectedVersion }
            : { version: current.version }),
        },
        data: updateData,
      });
      if (changed.count !== 1)
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      return tx.route.findUnique({ where: { id }, include });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function deleteRoute(id: string) {
  return prisma.$transaction(async (tx) => {
    const route = await tx.route.findUnique({ where: { id } });
    if (!route) return notFound("Route");
    const deletableStatuses: RouteStatus[] = [
      RouteStatus.DRAFT,
      RouteStatus.CANCELLED,
    ];
    if (!deletableStatuses.includes(route.status)) {
      conflict(
        "ROUTE_NOT_DELETABLE",
        "Only draft or cancelled routes can be deleted",
      );
    }
    await tx.delivery.updateMany({
      where: { routeId: id },
      data: { routeId: null, driverId: null, vehicleId: null },
    });
    return tx.route.delete({ where: { id } });
  });
}

export async function assignRoute(
  id: string,
  driverId: string | null,
  vehicleId: string | null,
  expectedVersion?: number,
) {
  return prisma.$transaction(
    async (tx) => {
      const current = await tx.route.findUnique({ where: { id } });
      if (!current) return notFound("Route");
      if (expectedVersion !== undefined && expectedVersion !== current.version)
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      await validateAssignment(tx, current.routeDate, driverId, vehicleId, id);
      const result = await tx.route.updateMany({
        where: { id, version: current.version },
        data: { driverId, vehicleId, version: { increment: 1 } },
      });
      if (result.count !== 1)
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      await tx.delivery.updateMany({
        where: { routeId: id },
        data: { driverId, vehicleId },
      });
      return tx.route.findUnique({ where: { id }, include });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function reorderStops(
  id: string,
  stops: StopInput[],
  expectedVersion?: number,
) {
  return prisma.$transaction(
    async (tx) => {
      const current = await tx.route.findUnique({ where: { id } });
      if (!current) return notFound("Route");
      if (expectedVersion !== undefined && expectedVersion !== current.version)
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      await validateStops(tx, stops, id);
      const existing = await tx.routeStop.findMany({
        where: { routeId: id },
        select: { id: true, deliveryId: true },
      });
      if (
        existing.length !== stops.length ||
        existing.some(
          (item) => !stops.find((stop) => stop.deliveryId === item.deliveryId),
        )
      ) {
        conflict(
          "STOP_SET_CONFLICT",
          "Reordering must include exactly the route's existing deliveries",
        );
      }
      await tx.routeStop.updateMany({
        where: { routeId: id },
        data: { stopOrder: { increment: 1000000 } },
      });
      for (const stop of stops) {
        await tx.routeStop.updateMany({
          where: { routeId: id, deliveryId: stop.deliveryId },
          data: { stopOrder: stop.stopOrder },
        });
      }
      const changed = await tx.route.updateMany({
        where: { id, version: current.version },
        data: { version: { increment: 1 } },
      });
      if (changed.count !== 1)
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      return tx.route.findUnique({ where: { id }, include });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function changeRouteStatus(
  id: string,
  status: RouteStatus,
  actorId: string,
  note?: string,
  expectedVersion?: number,
) {
  return prisma.$transaction(
    async (tx) => {
      const current = await tx.route.findUnique({ where: { id } });
      if (!current) return notFound("Route");
      if (expectedVersion !== undefined && expectedVersion !== current.version)
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      if (!canTransitionRoute(current.status, status))
        conflict(
          "INVALID_ROUTE_TRANSITION",
          `A route cannot move from ${current.status} to ${status}`,
        );
      if (status === RouteStatus.PLANNED && !current.driverId)
        conflict(
          "ROUTE_ASSIGNMENT_REQUIRED",
          "Assign a driver and vehicle before planning a route",
        );
      if (status === RouteStatus.COMPLETED) {
        const openStops = await tx.routeStop.count({
          where: {
            routeId: id,
            status: {
              notIn: [RouteStopStatus.DELIVERED, RouteStopStatus.SKIPPED],
            },
          },
        });
        if (openStops > 0) {
          conflict(
            "ROUTE_STOPS_INCOMPLETE",
            "Complete or skip every route stop before completing the route",
          );
        }
      }
      const changed = await tx.route.updateMany({
        where: { id, status: current.status, version: current.version },
        data: { status, version: { increment: 1 } },
      });
      if (changed.count !== 1)
        conflict(
          "ROUTE_STATUS_CONFLICT",
          "The route status changed; reload and try again",
        );
      await tx.routeStatusHistory.create({
        data: {
          routeId: id,
          fromStatus: current.status,
          toStatus: status,
          note,
          changedById: actorId,
        },
      });
      return tx.route.findUnique({ where: { id }, include });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function changeStopStatus(
  routeId: string,
  stopId: string,
  status: RouteStopStatus,
  actorId: string,
  note?: string,
  expectedVersion?: number,
) {
  return prisma.$transaction(
    async (tx) => {
      const route = await tx.route.findUnique({ where: { id: routeId } });
      if (!route) return notFound("Route");
      if (expectedVersion !== undefined && expectedVersion !== route.version) {
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      }
      const stop = await tx.routeStop.findFirst({
        where: { id: stopId, routeId },
      });
      if (!stop) return notFound("Route stop");
      if (!canTransitionStop(stop.status, status)) {
        conflict(
          "INVALID_ROUTE_STOP_TRANSITION",
          `A route stop cannot move from ${stop.status} to ${status}`,
        );
      }
      const timestamps =
        status === RouteStopStatus.ARRIVED
          ? { arrivedAt: new Date() }
          : status === RouteStopStatus.DELIVERED
            ? { completedAt: new Date() }
            : {};
      const updated = await tx.routeStop.updateMany({
        where: { id: stopId, routeId, status: stop.status },
        data: { status, notes: note, ...timestamps },
      });
      if (updated.count !== 1) {
        conflict(
          "ROUTE_STOP_STATUS_CONFLICT",
          "The route stop changed; reload and try again",
        );
      }
      const routeUpdated = await tx.route.updateMany({
        where: { id: routeId, version: route.version },
        data: { version: { increment: 1 } },
      });
      if (routeUpdated.count !== 1) {
        conflict(
          "ROUTE_VERSION_CONFLICT",
          "The route changed; reload and try again",
        );
      }
      return tx.route.findUnique({ where: { id: routeId }, include });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function listRouteHistory(id: string) {
  const route = await prisma.route.findUnique({ where: { id } });
  if (!route) return notFound("Route");
  return prisma.routeStatusHistory.findMany({
    where: { routeId: id },
    orderBy: { createdAt: "desc" },
    include: {
      changedBy: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
    },
  });
}

export async function dashboardSummary() {
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const tomorrow = new Date(todayStart);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const staleSince = new Date(now.getTime() - 15 * 60 * 1000);
  const [
    routesByStatus,
    deliveriesByStatus,
    activeDrivers,
    availableVehicles,
    todayRoutes,
    activeRoutes,
    inProgressRoutes,
    todayInProgressDeliveries,
    todayCompletedDeliveries,
    todayFailedDeliveries,
    latestEvent,
    latestLocation,
    inProgressRouteLocations,
  ] = await Promise.all([
    prisma.route.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.delivery.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.driver.count({
      where: {
        availabilityStatus: DriverAvailabilityStatus.AVAILABLE,
        user: { isActive: true },
      },
    }),
    prisma.vehicle.count({ where: { status: VehicleStatus.AVAILABLE } }),
    prisma.route.count({
      where: {
        routeDate: { gte: todayStart, lt: tomorrow },
        status: { not: RouteStatus.CANCELLED },
      },
    }),
    prisma.route.count({
      where: { status: { in: [RouteStatus.PLANNED, RouteStatus.IN_PROGRESS] } },
    }),
    prisma.route.count({ where: { status: RouteStatus.IN_PROGRESS } }),
    prisma.delivery.count({
      where: {
        status: { in: [DeliveryStatus.PICKED_UP, DeliveryStatus.IN_TRANSIT] },
        updatedAt: { gte: todayStart, lt: tomorrow },
      },
    }),
    prisma.delivery.count({
      where: {
        status: DeliveryStatus.DELIVERED,
        updatedAt: { gte: todayStart, lt: tomorrow },
      },
    }),
    prisma.delivery.count({
      where: {
        status: DeliveryStatus.FAILED,
        updatedAt: { gte: todayStart, lt: tomorrow },
      },
    }),
    prisma.trackingEvent.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    prisma.locationPing.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    prisma.route.findMany({
      where: { status: RouteStatus.IN_PROGRESS },
      select: {
        id: true,
        locationPings: {
          orderBy: { recordedAt: "desc" },
          take: 1,
          select: { recordedAt: true },
        },
      },
    }),
  ]);
  const trackingUpdates = [latestEvent?.createdAt, latestLocation?.createdAt]
    .filter((value): value is Date => Boolean(value))
    .sort((a, b) => b.getTime() - a.getTime());
  return {
    routes: Object.fromEntries(
      routesByStatus.map((item) => [item.status, item._count._all]),
    ),
    deliveries: Object.fromEntries(
      deliveriesByStatus.map((item) => [item.status, item._count._all]),
    ),
    activeDrivers,
    availableVehicles,
    todayRoutes,
    tracking: {
      activeRoutes,
      inProgressRoutes,
      today: {
        inProgressDeliveries: todayInProgressDeliveries,
        completedDeliveries: todayCompletedDeliveries,
        failedDeliveries: todayFailedDeliveries,
      },
      lastUpdate: trackingUpdates[0] ?? null,
      staleRoutes: inProgressRouteLocations.filter(
        (route) =>
          !route.locationPings[0] ||
          route.locationPings[0].recordedAt < staleSince,
      ).length,
    },
  };
}
