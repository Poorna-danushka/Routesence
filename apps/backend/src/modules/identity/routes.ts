import { Router } from "express";
import { asyncHandler } from "../../common/async-handler.js";
import { authenticate } from "../../middleware/authenticate.js";
import { requirePermission } from "../../middleware/require-permission.js";
import { validate } from "../../middleware/validate.js";
import * as service from "./service.js";
import * as schema from "./schemas.js";
import { makeCrud, serializers } from "./controller.js";

const router = Router();
router.use(authenticate);

const users = makeCrud(
  "User",
  "users",
  {
    list: service.listUsers,
    get: service.getUser,
    create: service.createUser as unknown as (
      value: unknown,
    ) => Promise<unknown>,
    update: (value) => {
      const { id, ...data } = value as {
        id: string;
        email?: string;
        password?: string;
        firstName?: string;
        lastName?: string;
        phone?: string;
        isActive?: boolean;
        roleId?: string;
      };
      return service.updateUser(id, data);
    },
    remove: service.deleteUser,
  },
  serializers.users,
);
const customers = makeCrud(
  "Customer",
  "customers",
  {
    list: service.listCustomers,
    get: service.getCustomer,
    create: service.createCustomer as unknown as (
      value: unknown,
    ) => Promise<unknown>,
    update: (value) => {
      const { id, ...data } = value as {
        id: string;
        userId?: string;
        companyName?: string;
        address?: string;
        city?: string;
        postalCode?: string;
        country?: string;
        status?: "ACTIVE" | "INACTIVE";
      };
      return service.updateCustomer(id, data);
    },
    remove: service.deleteCustomer,
  },
  serializers.customers,
);
const drivers = makeCrud(
  "Driver",
  "drivers",
  {
    list: service.listDrivers,
    get: service.getDriver,
    create: service.createDriver as unknown as (
      value: unknown,
    ) => Promise<unknown>,
    update: (value) => {
      const { id, ...data } = value as {
        id: string;
        userId?: string;
        licenseNumber?: string;
        licenseExpiry?: Date;
        availabilityStatus?: "AVAILABLE" | "UNAVAILABLE" | "ON_LEAVE";
      };
      return service.updateDriver(id, data);
    },
    remove: service.deleteDriver,
  },
  serializers.drivers,
);
const vehicles = makeCrud(
  "Vehicle",
  "vehicles",
  {
    list: service.listVehicles,
    get: service.getVehicle,
    create: service.createVehicle as unknown as (
      value: unknown,
    ) => Promise<unknown>,
    update: (value) => {
      const { id, ...data } = value as {
        id: string;
        registrationNumber?: string;
        type?: string;
        capacity?: number;
        driverId?: string;
        status?: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "INACTIVE";
      };
      return service.updateVehicle(id, data);
    },
    remove: service.deleteVehicle,
  },
  serializers.vehicles,
);
const roles = makeCrud(
  "Role",
  "roles",
  {
    list: service.listRoles,
    get: service.getRole,
    create: service.createRole as unknown as (
      value: unknown,
    ) => Promise<unknown>,
    update: (value) => {
      const { id, ...data } = value as {
        id: string;
        name?: string;
        description?: string;
        permissionIds?: string[];
      };
      return service.updateRole(id, data);
    },
    remove: service.deleteRole,
  },
  serializers.roles,
);
const permissions = makeCrud(
  "Permission",
  "permissions",
  {
    list: service.listPermissions,
    get: service.getPermission,
    create: service.createPermission as unknown as (
      value: unknown,
    ) => Promise<unknown>,
    update: (value) => {
      const { id, ...data } = value as {
        id: string;
        name?: string;
        resource?: string;
        action?: string;
        description?: string;
      };
      return service.updatePermission(id, data);
    },
    remove: service.deletePermission,
  },
  serializers.permissions,
);
const auditLogs = makeCrud(
  "AuditLog",
  "audit-logs",
  {
    list: service.listAuditLogs,
    get: service.getAuditLog,
    create: (value) =>
      service.createAuditLog(
        value as {
          action: string;
          entityType: string;
          entityId?: string;
          metadata?: Record<string, unknown>;
        },
        undefined,
      ),
    update: (value) => {
      const { id, ...data } = value as {
        id: string;
        action?: string;
        entityType?: string;
        entityId?: string;
        metadata?: Record<string, unknown>;
      };
      return service.updateAuditLog(id, data);
    },
    remove: service.deleteAuditLog,
  },
  serializers["audit-logs"],
);

function mount(
  path: string,
  crud: ReturnType<typeof makeCrud>,
  createSchema: Parameters<typeof validate>[0],
  updateSchema: Parameters<typeof validate>[0],
) {
  router.get(
    path,
    requirePermission(`${crud.permissionName}:read`),
    validate(schema.listSchema),
    asyncHandler(crud.list),
  );
  router.get(
    `${path}/:id`,
    requirePermission(`${crud.permissionName}:read`),
    validate(schema.byIdSchema),
    asyncHandler(crud.get),
  );
  router.post(
    path,
    requirePermission(`${crud.permissionName}:create`),
    validate(createSchema),
    asyncHandler(crud.create),
  );
  router.patch(
    `${path}/:id`,
    requirePermission(`${crud.permissionName}:update`),
    validate(updateSchema),
    asyncHandler(crud.update),
  );
  router.delete(
    `${path}/:id`,
    requirePermission(`${crud.permissionName}:delete`),
    validate(schema.byIdSchema),
    asyncHandler(crud.remove),
  );
}

mount("/users", users, schema.userCreateSchema, schema.userUpdateSchema);
mount(
  "/customers",
  customers,
  schema.customerCreateSchema,
  schema.customerUpdateSchema,
);
mount(
  "/drivers",
  drivers,
  schema.driverCreateSchema,
  schema.driverUpdateSchema,
);
mount(
  "/vehicles",
  vehicles,
  schema.vehicleCreateSchema,
  schema.vehicleUpdateSchema,
);
mount("/roles", roles, schema.roleCreateSchema, schema.roleUpdateSchema);
mount(
  "/permissions",
  permissions,
  schema.permissionCreateSchema,
  schema.permissionUpdateSchema,
);
mount(
  "/audit-logs",
  auditLogs,
  schema.auditCreateSchema,
  schema.auditUpdateSchema,
);

export const identityRouter = router;
