import { z } from "zod";
import { hasContiguousStopOrder } from "./rules.js";

export const routeStatus = z.enum([
  "DRAFT",
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);

const idParams = z.object({ id: z.string().cuid() });
const empty = z.object({});
const envelope = <T extends z.ZodTypeAny>(
  body: T,
  params: typeof empty = empty,
) => z.object({ body, params, query: empty });

const address = z.string().trim().min(1).max(500);
const stop = z.object({
  deliveryId: z.string().cuid(),
  stopOrder: z.number().int().positive(),
});
const stops = z
  .array(stop)
  .max(500)
  .superRefine((items, ctx) => {
    const orders = new Set(items.map((item) => item.stopOrder));
    const deliveries = new Set(items.map((item) => item.deliveryId));
    if (orders.size !== items.length) {
      ctx.addIssue({ code: "custom", message: "Stop orders must be unique" });
    }
    if (deliveries.size !== items.length) {
      ctx.addIssue({ code: "custom", message: "Deliveries must be unique" });
    }
    if (!hasContiguousStopOrder(items)) {
      items.forEach((item, index) => {
        if (item.stopOrder !== index + 1) {
          ctx.addIssue({
            code: "custom",
            path: [index, "stopOrder"],
            message: "Stop orders must be contiguous starting at 1",
          });
        }
      });
    }
  });

export const listSchema = z.object({
  body: empty.default({}),
  params: empty,
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(25),
    status: routeStatus.optional(),
    driverId: z.string().cuid().optional(),
    vehicleId: z.string().cuid().optional(),
    routeDate: z.coerce.date().optional(),
    search: z.string().trim().max(120).optional(),
  }),
});

const routeFields = z.object({
  routeNumber: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(120),
  origin: address,
  destination: address,
  routeDate: z.coerce.date(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  driverId: z.string().cuid().nullable().optional(),
  vehicleId: z.string().cuid().nullable().optional(),
  stops,
});

export const createSchema = envelope(
  routeFields.superRefine((value, ctx) => {
    if (value.startTime && value.endTime && value.endTime <= value.startTime) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time must be after start time",
      });
    }
  }),
);

export const updateSchema = envelope(
  routeFields
    .partial()
    .extend({
      expectedVersion: z.number().int().nonnegative().optional(),
    })
    .superRefine((value, ctx) => {
      if (
        value.startTime &&
        value.endTime &&
        value.endTime <= value.startTime
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["endTime"],
          message: "End time must be after start time",
        });
      }
    }),
  idParams,
);

export const statusSchema = envelope(
  z.object({
    status: routeStatus,
    note: z.string().trim().max(500).optional(),
    expectedVersion: z.number().int().nonnegative().optional(),
  }),
  idParams,
);

export const stopStatus = z.enum([
  "PENDING",
  "ARRIVED",
  "DELIVERED",
  "FAILED",
  "SKIPPED",
]);

export const stopStatusSchema = envelope(
  z.object({
    status: stopStatus,
    note: z.string().trim().max(500).optional(),
    expectedVersion: z.number().int().nonnegative().optional(),
  }),
  z.object({ id: z.string().cuid(), stopId: z.string().cuid() }),
);

export const assignSchema = envelope(
  z.object({
    driverId: z.string().cuid().nullable(),
    vehicleId: z.string().cuid().nullable(),
    expectedVersion: z.number().int().nonnegative().optional(),
  }),
  idParams,
);

export const reorderSchema = envelope(
  z.object({
    stops,
    expectedVersion: z.number().int().nonnegative().optional(),
  }),
  idParams,
);

export const byIdSchema = z.object({
  body: empty.default({}),
  params: idParams,
  query: empty,
});
