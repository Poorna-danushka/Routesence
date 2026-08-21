import { z } from "zod";

export const deliveryStatus = z.enum([
  "PENDING",
  "ASSIGNED",
  "PICKED_UP",
  "IN_TRANSIT",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
]);

const idParams = z.object({ id: z.string().cuid() });
const empty = z.object({});
const envelope = <T extends z.ZodObject<z.ZodRawShape>>(
  body: T,
  params: typeof empty = empty,
) => z.object({ body, params, query: empty });

export const listSchema = z.object({
  body: empty.default({}),
  params: empty,
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(25),
    status: deliveryStatus.optional(),
    customerId: z.string().cuid().optional(),
    driverId: z.string().cuid().optional(),
    search: z.string().max(120).optional(),
  }),
});

const address = z.string().trim().min(1).max(500);
export const createSchema = envelope(
  z.object({
    referenceNumber: z.string().trim().min(1).max(60),
    customerId: z.string().cuid(),
    driverId: z.string().cuid().optional(),
    vehicleId: z.string().cuid().optional(),
    pickupAddress: address,
    deliveryAddress: address,
    recipientName: z.string().trim().min(1).max(120),
    recipientPhone: z.string().trim().max(30).optional(),
    packageDescription: z.string().trim().max(500).optional(),
    packageWeight: z.number().finite().positive().optional(),
    scheduledAt: z.coerce.date().optional(),
    notes: z.string().trim().max(1000).optional(),
  }),
);

export const updateSchema = envelope(
  createSchema.shape.body.partial(),
  idParams,
);

export const statusSchema = envelope(
  z.object({
    status: deliveryStatus,
    note: z.string().trim().max(500).optional(),
  }),
  idParams,
);

export const byIdSchema = z.object({
  body: empty.default({}),
  params: idParams,
  query: empty,
});
