import { z } from "zod";

const idParams = z.object({ id: z.string().cuid() });
const empty = z.object({});
const listQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
});
const envelope = <
  TBody extends z.ZodObject<z.ZodRawShape>,
  TParams extends z.ZodObject<z.ZodRawShape> = typeof empty,
  TQuery extends z.ZodObject<z.ZodRawShape> = typeof empty,
>(
  body: TBody,
  params: TParams = empty as TParams,
  query: TQuery = empty as TQuery,
) => z.object({ body, params, query });

export const listSchema = z.object({
  body: empty.default({}),
  params: empty,
  query: listQuery,
});
export const userCreateSchema = envelope(
  z.object({
    email: z
      .string()
      .email()
      .transform((value) => value.toLowerCase()),
    password: z.string().min(8).max(128),
    firstName: z.string().min(1).max(80),
    lastName: z.string().min(1).max(80),
    phone: z.string().max(30).optional(),
    isActive: z.boolean().optional(),
    roleId: z.string().cuid(),
  }),
);
export const userUpdateSchema = envelope(
  userCreateSchema.shape.body
    .partial()
    .omit({ password: true })
    .extend({
      password: z.string().min(8).max(128).optional(),
    }),
  idParams,
);

export const customerCreateSchema = envelope(
  z.object({
    userId: z.string().cuid(),
    companyName: z.string().max(120).optional(),
    address: z.string().max(500).optional(),
    city: z.string().max(80).optional(),
    postalCode: z.string().max(20).optional(),
    country: z.string().max(80).optional(),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  }),
);
export const customerUpdateSchema = envelope(
  customerCreateSchema.shape.body.partial(),
  idParams,
);

export const driverCreateSchema = envelope(
  z.object({
    userId: z.string().cuid(),
    licenseNumber: z.string().min(1).max(80),
    licenseExpiry: z.coerce.date(),
    availabilityStatus: z
      .enum(["AVAILABLE", "UNAVAILABLE", "ON_LEAVE"])
      .optional(),
  }),
);
export const driverUpdateSchema = envelope(
  driverCreateSchema.shape.body.partial(),
  idParams,
);

export const vehicleCreateSchema = envelope(
  z.object({
    registrationNumber: z.string().min(1).max(30),
    type: z.string().min(1).max(50),
    capacity: z.number().int().nonnegative(),
    driverId: z.string().cuid().optional(),
    status: z
      .enum(["AVAILABLE", "IN_USE", "MAINTENANCE", "INACTIVE"])
      .optional(),
  }),
);
export const vehicleUpdateSchema = envelope(
  vehicleCreateSchema.shape.body.partial(),
  idParams,
);

export const roleCreateSchema = envelope(
  z.object({
    name: z.string().min(1).max(80),
    description: z.string().max(255).optional(),
    permissionIds: z.array(z.string().cuid()).default([]),
  }),
);
export const roleUpdateSchema = envelope(
  roleCreateSchema.shape.body.partial(),
  idParams,
);

export const permissionCreateSchema = envelope(
  z.object({
    name: z.string().min(1).max(120),
    resource: z.string().min(1).max(80),
    action: z.string().min(1).max(40),
    description: z.string().max(255).optional(),
  }),
);
export const permissionUpdateSchema = envelope(
  permissionCreateSchema.shape.body.partial(),
  idParams,
);

export const auditCreateSchema = envelope(
  z.object({
    action: z.string().min(1).max(80),
    entityType: z.string().min(1).max(80),
    entityId: z.string().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  }),
);
export const auditUpdateSchema = envelope(
  auditCreateSchema.shape.body.partial(),
  idParams,
);
export const byIdSchema = z.object({
  body: empty.default({}),
  params: idParams,
  query: empty,
});
