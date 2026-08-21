import type { Request, Response } from "express";
import { recordAudit } from "../../common/audit.js";
import {
  serializeAuditLog,
  serializeCustomer,
  serializeDriver,
  serializePermission,
  serializeRole,
  serializeUser,
  serializeVehicle,
} from "../../common/serialize.js";

type List = (page: number, limit: number) => Promise<unknown>;
type Get = (id: string) => Promise<unknown>;
type Mutate = (value: unknown) => Promise<unknown>;
type Remove = (id: string) => Promise<unknown>;

export function makeCrud(
  entityType: string,
  permissionName: string,
  service: {
    list: List;
    get: Get;
    create: Mutate;
    update: Mutate;
    remove: Remove;
  },
  serialize: (value: never) => unknown = (value) => value,
) {
  const mutation = (
    action: string,
    operation: () => Promise<unknown>,
    req: Request,
    res: Response,
  ) =>
    operation().then(async (result) => {
      const id =
        typeof result === "object" && result !== null && "id" in result
          ? String((result as { id: unknown }).id)
          : String(req.params.id);
      await recordAudit(
        req,
        `${action}_${entityType.toLowerCase()}`,
        entityType,
        id,
      );
      res
        .status(action === "create" ? 201 : 200)
        .json({ success: true, data: serialize(result as never) });
    });

  return {
    list: async (req: Request, res: Response) => {
      const data = await service.list(
        Number(req.query.page),
        Number(req.query.limit),
      );
      res.json({ success: true, data: (data as never[]).map(serialize) });
    },
    get: async (req: Request, res: Response) => {
      const data = await service.get(String(req.params.id));
      res.json({ success: true, data: serialize(data as never) });
    },
    create: async (req: Request, res: Response) =>
      mutation("create", () => service.create(req.body), req, res),
    update: async (req: Request, res: Response) =>
      mutation(
        "update",
        () => service.update({ id: String(req.params.id), ...req.body }),
        req,
        res,
      ),
    remove: async (req: Request, res: Response) =>
      mutation("delete", () => service.remove(String(req.params.id)), req, res),
    permissionName,
  };
}

export const serializers = {
  users: serializeUser as (value: never) => unknown,
  customers: serializeCustomer as (value: never) => unknown,
  drivers: serializeDriver as (value: never) => unknown,
  vehicles: serializeVehicle as (value: never) => unknown,
  roles: serializeRole as (value: never) => unknown,
  permissions: serializePermission as (value: never) => unknown,
  "audit-logs": serializeAuditLog as (value: never) => unknown,
};
