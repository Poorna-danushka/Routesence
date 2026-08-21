import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database.js";
import { HttpError } from "../../common/http-error.js";

const userInclude = {
  role: { include: { permissions: { include: { permission: true } } } },
} as const;
const paging = (page: number, limit: number) => ({
  skip: (page - 1) * limit,
  take: limit,
});
const notFound = (name: string): never => {
  throw new HttpError(404, "NOT_FOUND", `${name} not found`);
};

export async function listUsers(page: number, limit: number) {
  return prisma.user.findMany({
    ...paging(page, limit),
    include: userInclude,
    orderBy: { createdAt: "desc" },
  });
}
export async function getUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: userInclude,
  });
  return user ?? notFound("User");
}
export async function createUser(data: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isActive?: boolean;
  roleId: string;
}) {
  const { password, roleId, ...fields } = data;
  return prisma.user.create({
    data: {
      ...fields,
      passwordHash: await bcrypt.hash(password, 12),
      role: { connect: { id: roleId } },
    },
    include: userInclude,
  });
}
export async function updateUser(
  id: string,
  data: {
    email?: string;
    password?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    isActive?: boolean;
    roleId?: string;
  },
) {
  const { password, roleId, ...fields } = data;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return notFound("User");
  return prisma.user.update({
    where: { id },
    data: {
      ...fields,
      ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}),
      ...(roleId ? { role: { connect: { id: roleId } } } : {}),
    },
    include: userInclude,
  });
}
export async function deleteUser(id: string) {
  try {
    return await prisma.user.delete({ where: { id } });
  } catch {
    return notFound("User");
  }
}

export async function listCustomers(page: number, limit: number) {
  return prisma.customer.findMany({
    ...paging(page, limit),
    orderBy: { createdAt: "desc" },
  });
}
export async function getCustomer(id: string) {
  return (
    (await prisma.customer.findUnique({ where: { id } })) ??
    notFound("Customer")
  );
}
export async function createCustomer(data: {
  userId: string;
  companyName?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  status?: "ACTIVE" | "INACTIVE";
}) {
  return prisma.customer.create({ data });
}
export async function updateCustomer(
  id: string,
  data: {
    userId?: string;
    companyName?: string;
    address?: string;
    city?: string;
    postalCode?: string;
    country?: string;
    status?: "ACTIVE" | "INACTIVE";
  },
) {
  try {
    return await prisma.customer.update({ where: { id }, data });
  } catch {
    return notFound("Customer");
  }
}
export async function deleteCustomer(id: string) {
  try {
    return await prisma.customer.delete({ where: { id } });
  } catch {
    return notFound("Customer");
  }
}

export async function listDrivers(page: number, limit: number) {
  return prisma.driver.findMany({
    ...paging(page, limit),
    orderBy: { createdAt: "desc" },
  });
}
export async function getDriver(id: string) {
  return (
    (await prisma.driver.findUnique({ where: { id } })) ?? notFound("Driver")
  );
}
export async function createDriver(data: {
  userId: string;
  licenseNumber: string;
  licenseExpiry: Date;
  availabilityStatus?: "AVAILABLE" | "UNAVAILABLE" | "ON_LEAVE";
}) {
  return prisma.driver.create({ data });
}
export async function updateDriver(
  id: string,
  data: {
    userId?: string;
    licenseNumber?: string;
    licenseExpiry?: Date;
    availabilityStatus?: "AVAILABLE" | "UNAVAILABLE" | "ON_LEAVE";
  },
) {
  try {
    return await prisma.driver.update({ where: { id }, data });
  } catch {
    return notFound("Driver");
  }
}
export async function deleteDriver(id: string) {
  try {
    return await prisma.driver.delete({ where: { id } });
  } catch {
    return notFound("Driver");
  }
}

export async function listVehicles(page: number, limit: number) {
  return prisma.vehicle.findMany({
    ...paging(page, limit),
    orderBy: { createdAt: "desc" },
  });
}
export async function getVehicle(id: string) {
  return (
    (await prisma.vehicle.findUnique({ where: { id } })) ?? notFound("Vehicle")
  );
}
export async function createVehicle(data: {
  registrationNumber: string;
  type: string;
  capacity: number;
  driverId?: string;
  status?: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "INACTIVE";
}) {
  return prisma.vehicle.create({ data });
}
export async function updateVehicle(
  id: string,
  data: {
    registrationNumber?: string;
    type?: string;
    capacity?: number;
    driverId?: string;
    status?: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "INACTIVE";
  },
) {
  try {
    return await prisma.vehicle.update({ where: { id }, data });
  } catch {
    return notFound("Vehicle");
  }
}
export async function deleteVehicle(id: string) {
  try {
    return await prisma.vehicle.delete({ where: { id } });
  } catch {
    return notFound("Vehicle");
  }
}

export async function listRoles(page: number, limit: number) {
  return prisma.role.findMany({
    ...paging(page, limit),
    include: { permissions: { include: { permission: true } } },
    orderBy: { createdAt: "desc" },
  });
}
export async function getRole(id: string) {
  return (
    (await prisma.role.findUnique({
      where: { id },
      include: { permissions: { include: { permission: true } } },
    })) ?? notFound("Role")
  );
}
export async function createRole(data: {
  name: string;
  description?: string;
  permissionIds: string[];
}) {
  const { permissionIds, ...fields } = data;
  return prisma.role.create({
    data: {
      ...fields,
      permissions: {
        create: permissionIds.map((permissionId) => ({ permissionId })),
      },
    },
    include: { permissions: { include: { permission: true } } },
  });
}
export async function updateRole(
  id: string,
  data: { name?: string; description?: string; permissionIds?: string[] },
) {
  const { permissionIds, ...fields } = data;
  try {
    return await prisma.role.update({
      where: { id },
      data: {
        ...fields,
        ...(permissionIds
          ? {
              permissions: {
                deleteMany: {},
                create: permissionIds.map((permissionId) => ({ permissionId })),
              },
            }
          : {}),
      },
      include: { permissions: { include: { permission: true } } },
    });
  } catch {
    return notFound("Role");
  }
}
export async function deleteRole(id: string) {
  try {
    return await prisma.role.delete({ where: { id } });
  } catch {
    return notFound("Role");
  }
}

export async function listPermissions(page: number, limit: number) {
  return prisma.permission.findMany({
    ...paging(page, limit),
    orderBy: { createdAt: "desc" },
  });
}
export async function getPermission(id: string) {
  return (
    (await prisma.permission.findUnique({ where: { id } })) ??
    notFound("Permission")
  );
}
export async function createPermission(data: {
  name: string;
  resource: string;
  action: string;
  description?: string;
}) {
  return prisma.permission.create({ data });
}
export async function updatePermission(
  id: string,
  data: {
    name?: string;
    resource?: string;
    action?: string;
    description?: string;
  },
) {
  try {
    return await prisma.permission.update({ where: { id }, data });
  } catch {
    return notFound("Permission");
  }
}
export async function deletePermission(id: string) {
  try {
    return await prisma.permission.delete({ where: { id } });
  } catch {
    return notFound("Permission");
  }
}

export async function listAuditLogs(page: number, limit: number) {
  return prisma.auditLog.findMany({
    ...paging(page, limit),
    include: {
      actor: {
        select: { id: true, email: true, firstName: true, lastName: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
export async function getAuditLog(id: string) {
  return (
    (await prisma.auditLog.findUnique({
      where: { id },
      include: {
        actor: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    })) ?? notFound("Audit log")
  );
}
export async function createAuditLog(
  data: {
    action: string;
    entityType: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
  },
  actorId?: string,
) {
  return prisma.auditLog.create({
    data: {
      ...data,
      ...(actorId ? { actorId } : {}),
      metadata: data.metadata as Prisma.InputJsonValue | undefined,
    },
  });
}
export async function updateAuditLog(
  id: string,
  data: {
    action?: string;
    entityType?: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
  },
) {
  try {
    return await prisma.auditLog.update({
      where: { id },
      data: {
        ...data,
        metadata: data.metadata as Prisma.InputJsonValue | undefined,
      },
    });
  } catch {
    return notFound("Audit log");
  }
}
export async function deleteAuditLog(id: string) {
  try {
    return await prisma.auditLog.delete({ where: { id } });
  } catch {
    return notFound("Audit log");
  }
}
