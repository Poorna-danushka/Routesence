import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

dotenv.config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), "../../../.env"),
});

const prisma = new PrismaClient();

const resources = [
  "users",
  "user",
  "customers",
  "customer",
  "drivers",
  "driver",
  "vehicles",
  "vehicle",
  "deliveries",
  "delivery",
  "roles",
  "permissions",
  "audit-logs",
];
const actions = ["read", "create", "update", "delete"];

async function main() {
  const permissions = [];
  for (const resource of resources) {
    for (const action of actions) {
      permissions.push(
        await prisma.permission.upsert({
          where: { resource_action: { resource, action } },
          update: {},
          create: {
            name: `${resource}:${action}`,
            resource,
            action,
            description: `Can ${action} ${resource}`,
          },
        }),
      );
    }
  }
  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: { name: "ADMIN", description: "Full platform access" },
  });
  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({
      roleId: adminRole.id,
      permissionId: permission.id,
    })),
    skipDuplicates: true,
  });
  const roleDefinitions = [
    {
      name: "DISPATCHER",
      resources: [
        "users",
        "customers",
        "drivers",
        "vehicles",
        "deliveries",
        "audit-logs",
      ],
    },
    {
      name: "DRIVER",
      resources: ["driver", "vehicle", "deliveries"],
    },
    { name: "CUSTOMER", resources: ["customer", "deliveries"] },
  ];
  for (const definition of roleDefinitions) {
    const role = await prisma.role.upsert({
      where: { name: definition.name },
      update: {},
      create: {
        name: definition.name,
        description: `${definition.name} access`,
      },
    });
    const allowed = permissions.filter((permission) =>
      definition.resources.includes(permission.resource),
    );
    await prisma.rolePermission.createMany({
      data: allowed.map((permission) => ({
        roleId: role.id,
        permissionId: permission.id,
      })),
      skipDuplicates: true,
    });
  }

  const email = process.env.DEV_ADMIN_EMAIL;
  const password = process.env.DEV_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "DEV_ADMIN_EMAIL and DEV_ADMIN_PASSWORD are required to seed the development admin",
    );
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      isActive: true,
      passwordHash,
      role: { connect: { id: adminRole.id } },
    },
    create: {
      email,
      passwordHash,
      firstName: "Platform",
      lastName: "Administrator",
      role: { connect: { id: adminRole.id } },
    },
  });
  console.log(`Seeded admin ${admin.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
