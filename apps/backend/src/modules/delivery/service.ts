import { DeliveryStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/database.js";
import { HttpError } from "../../common/http-error.js";

const include = {
  customer: {
    select: { id: true, companyName: true, userId: true },
  },
  driver: {
    select: {
      id: true,
      licenseNumber: true,
      user: { select: { id: true, firstName: true, lastName: true } },
    },
  },
  vehicle: {
    select: { id: true, registrationNumber: true, type: true },
  },
} as const;

const historyInclude = {
  changedBy: {
    select: { id: true, firstName: true, lastName: true, email: true },
  },
} as const;

const transitions: Record<DeliveryStatus, readonly DeliveryStatus[]> = {
  PENDING: [DeliveryStatus.ASSIGNED, DeliveryStatus.CANCELLED],
  ASSIGNED: [
    DeliveryStatus.PICKED_UP,
    DeliveryStatus.PENDING,
    DeliveryStatus.CANCELLED,
  ],
  PICKED_UP: [DeliveryStatus.IN_TRANSIT, DeliveryStatus.FAILED],
  IN_TRANSIT: [DeliveryStatus.DELIVERED, DeliveryStatus.FAILED],
  DELIVERED: [],
  FAILED: [DeliveryStatus.PENDING, DeliveryStatus.CANCELLED],
  CANCELLED: [],
};

const notFound = (name: string): never => {
  throw new HttpError(404, "NOT_FOUND", `${name} not found`);
};

type DeliveryFields = {
  referenceNumber: string;
  customerId: string;
  driverId?: string;
  vehicleId?: string;
  pickupAddress: string;
  deliveryAddress: string;
  recipientName: string;
  recipientPhone?: string;
  packageDescription?: string;
  packageWeight?: number;
  scheduledAt?: Date;
  notes?: string;
};

export async function listDeliveries(
  page: number,
  limit: number,
  filters: {
    status?: DeliveryStatus;
    customerId?: string;
    driverId?: string;
    search?: string;
  } = {},
) {
  const where: Prisma.DeliveryWhereInput = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.customerId ? { customerId: filters.customerId } : {}),
    ...(filters.driverId ? { driverId: filters.driverId } : {}),
    ...(filters.search
      ? {
          OR: [
            {
              referenceNumber: {
                contains: filters.search,
                mode: "insensitive",
              },
            },
            {
              recipientName: { contains: filters.search, mode: "insensitive" },
            },
            {
              deliveryAddress: {
                contains: filters.search,
                mode: "insensitive",
              },
            },
          ],
        }
      : {}),
  };
  return prisma.delivery.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    include,
    orderBy: { createdAt: "desc" },
  });
}

export async function getDelivery(id: string) {
  return (
    (await prisma.delivery.findUnique({
      where: { id },
      include: {
        ...include,
        statusHistory: {
          include: historyInclude,
          orderBy: { createdAt: "desc" },
        },
      },
    })) ?? notFound("Delivery")
  );
}

export async function createDelivery(data: DeliveryFields, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const delivery = await tx.delivery.create({
      data: {
        ...data,
        statusHistory: {
          create: {
            toStatus: DeliveryStatus.PENDING,
            note: "Delivery created",
            changedById: actorId,
          },
        },
      },
      include,
    });
    return delivery;
  });
}

export async function updateDelivery(
  id: string,
  data: Partial<DeliveryFields>,
) {
  try {
    return await prisma.delivery.update({ where: { id }, data, include });
  } catch {
    return notFound("Delivery");
  }
}

export async function deleteDelivery(id: string) {
  try {
    return await prisma.delivery.delete({ where: { id } });
  } catch {
    return notFound("Delivery");
  }
}

export async function listDeliveryHistory(id: string) {
  const delivery = await prisma.delivery.findUnique({ where: { id } });
  if (!delivery) return notFound("Delivery");
  return prisma.deliveryStatusHistory.findMany({
    where: { deliveryId: id },
    include: historyInclude,
    orderBy: { createdAt: "desc" },
  });
}

export async function changeDeliveryStatus(
  id: string,
  status: DeliveryStatus,
  actorId: string,
  note?: string,
) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.delivery.findUnique({ where: { id } });
    if (!current) return notFound("Delivery");
    if (!transitions[current.status].includes(status)) {
      throw new HttpError(
        409,
        "INVALID_DELIVERY_TRANSITION",
        `A delivery cannot move from ${current.status} to ${status}`,
      );
    }
    const changed = await tx.delivery.updateMany({
      where: { id, status: current.status },
      data: { status },
    });
    if (changed.count !== 1) {
      throw new HttpError(
        409,
        "DELIVERY_STATUS_CONFLICT",
        "The delivery status changed; reload and try again",
      );
    }
    const updated = await tx.delivery.findUnique({ where: { id }, include });
    if (!updated) return notFound("Delivery");
    await tx.deliveryStatusHistory.create({
      data: {
        deliveryId: id,
        fromStatus: current.status,
        toStatus: status,
        note,
        changedById: actorId,
      },
    });
    return updated;
  });
}
