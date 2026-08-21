import { z } from "zod";
import { trackingEventTypes } from "./rules.js";

const empty = z.object({});
const idParams = z.object({ id: z.string().cuid() });
const envelope = <T extends z.ZodTypeAny>(body: T, params = idParams) =>
  z.object({ body, params, query: empty });
const listEnvelope = z.object({
  body: empty.default({}),
  params: idParams,
  query: z.object({
    limit: z.coerce.number().int().positive().max(200).default(50),
  }),
});

export const eventSchema = envelope(
  z.object({
    type: z.enum(trackingEventTypes),
    routeStopId: z.string().cuid().optional(),
    deliveryId: z.string().cuid().optional(),
    note: z.string().trim().max(1000).optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
    occurredAt: z.coerce.date().optional(),
  }),
);

export const locationSchema = envelope(
  z.object({
    routeStopId: z.string().cuid().optional(),
    deliveryId: z.string().cuid().optional(),
    latitude: z.number().finite().min(-90).max(90),
    longitude: z.number().finite().min(-180).max(180),
    accuracyMeters: z.number().finite().nonnegative().optional(),
    source: z.string().trim().min(1).max(60).default("manual"),
    recordedAt: z.coerce.date().optional(),
  }),
);

export const routeEventSchema = eventSchema;
export const routeLocationSchema = locationSchema;
export const deliveryEventSchema = eventSchema;
export const deliveryLocationSchema = locationSchema;
export const routeEventsListSchema = listEnvelope;
export const routeLocationsListSchema = listEnvelope;
export const deliveryEventsListSchema = listEnvelope;
export const deliveryLocationsListSchema = listEnvelope;
