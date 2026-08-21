import type {
  AuditLog,
  Customer,
  Driver,
  Permission,
  Role,
  User,
  Vehicle,
} from "@prisma/client";

type UserWithRole = User & {
  role?: (Role & { permissions?: Array<{ permission: Permission }> }) | null;
};

export function serializeUser(user: UserWithRole) {
  const role = user.role
    ? {
        id: user.role.id,
        name: user.role.name,
        permissions:
          user.role.permissions?.map(({ permission }) => permission.name) ?? [],
      }
    : undefined;
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    isActive: user.isActive,
    role,
    roles: role ? [role] : [],
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function serializeCustomer(customer: Customer) {
  return customer;
}
export function serializeDriver(driver: Driver) {
  return driver;
}
export function serializeVehicle(vehicle: Vehicle) {
  return vehicle;
}
export function serializeRole(role: Role & { permissions?: unknown }) {
  return role;
}
export function serializePermission(permission: Permission) {
  return permission;
}
export function serializeAuditLog(log: AuditLog) {
  return log;
}
