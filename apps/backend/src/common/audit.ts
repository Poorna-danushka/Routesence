import type { Request } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/database.js";

export async function recordAudit(
  req: Request,
  action: string,
  entityType: string,
  entityId?: string,
  metadata?: Record<string, unknown>,
) {
  await prisma.auditLog.create({
    data: {
      actorId: req.user?.id,
      action,
      entityType,
      entityId,
      metadata: metadata as Prisma.InputJsonValue | undefined,
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    },
  });
}
