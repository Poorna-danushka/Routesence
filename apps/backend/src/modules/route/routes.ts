import { Router } from "express";
import { RouteStatus } from "@prisma/client";
import { asyncHandler } from "../../common/async-handler.js";
import { recordAudit } from "../../common/audit.js";
import { authenticate } from "../../middleware/authenticate.js";
import { requirePermission } from "../../middleware/require-permission.js";
import { validate } from "../../middleware/validate.js";
import * as schema from "./schemas.js";
import * as service from "./service.js";

const router = Router();
router.use(authenticate);

router.get(
  "/routes",
  requirePermission("routes:read"),
  validate(schema.listSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.listRoutes(
        Number(req.query.page),
        Number(req.query.limit),
        {
          status: req.query.status as RouteStatus | undefined,
          driverId: req.query.driverId as string | undefined,
          vehicleId: req.query.vehicleId as string | undefined,
          routeDate: req.query.routeDate as Date | undefined,
          search: req.query.search as string | undefined,
        },
      ),
    });
  }),
);

router.get(
  "/routes/:id",
  requirePermission("routes:read"),
  validate(schema.byIdSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.getRoute(String(req.params.id)),
    });
  }),
);

router.post(
  "/routes",
  requirePermission("routes:create"),
  validate(schema.createSchema),
  asyncHandler(async (req, res) => {
    const route = await service.createRoute(req.body, req.user!.id);
    await recordAudit(req, "create_route", "Route", route.id);
    res.status(201).json({ success: true, data: route });
  }),
);

router.patch(
  "/routes/:id",
  requirePermission("routes:update"),
  validate(schema.updateSchema),
  asyncHandler(async (req, res) => {
    const route = await service.updateRoute(String(req.params.id), req.body);
    await recordAudit(req, "update_route", "Route", route?.id);
    res.json({ success: true, data: route });
  }),
);

router.delete(
  "/routes/:id",
  requirePermission("routes:delete"),
  validate(schema.byIdSchema),
  asyncHandler(async (req, res) => {
    const route = await service.deleteRoute(String(req.params.id));
    await recordAudit(req, "delete_route", "Route", route.id);
    res.json({ success: true, data: route });
  }),
);

router.post(
  "/routes/:id/status",
  requirePermission("routes:update"),
  validate(schema.statusSchema),
  asyncHandler(async (req, res) => {
    const route = await service.changeRouteStatus(
      String(req.params.id),
      req.body.status,
      req.user!.id,
      req.body.note,
      req.body.expectedVersion,
    );
    await recordAudit(req, "change_route_status", "Route", route?.id, {
      status: route?.status,
    });
    res.json({ success: true, data: route });
  }),
);

router.post(
  "/routes/:id/assign",
  requirePermission("routes:assign"),
  validate(schema.assignSchema),
  asyncHandler(async (req, res) => {
    const route = await service.assignRoute(
      String(req.params.id),
      req.body.driverId,
      req.body.vehicleId,
      req.body.expectedVersion,
    );
    await recordAudit(req, "assign_route", "Route", route?.id, {
      driverId: req.body.driverId,
      vehicleId: req.body.vehicleId,
    });
    res.json({ success: true, data: route });
  }),
);

router.post(
  "/routes/:id/stops/reorder",
  requirePermission("routes:update"),
  validate(schema.reorderSchema),
  asyncHandler(async (req, res) => {
    const route = await service.reorderStops(
      String(req.params.id),
      req.body.stops,
      req.body.expectedVersion,
    );

    router.post(
      "/routes/:id/stops/:stopId/status",
      requirePermission("routes:update"),
      validate(schema.stopStatusSchema),
      asyncHandler(async (req, res) => {
        const route = await service.changeStopStatus(
          String(req.params.id),
          String(req.params.stopId),
          req.body.status,
          req.user!.id,
          req.body.note,
          req.body.expectedVersion,
        );
        await recordAudit(
          req,
          "change_route_stop_status",
          "RouteStop",
          String(req.params.stopId),
          {
            status: req.body.status,
            routeId: req.params.id,
          },
        );
        res.json({ success: true, data: route });
      }),
    );
    await recordAudit(req, "reorder_route_stops", "Route", route?.id);
    res.json({ success: true, data: route });
  }),
);

router.get(
  "/routes/:id/history",
  requirePermission("routes:read"),
  validate(schema.byIdSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.listRouteHistory(String(req.params.id)),
    });
  }),
);

router.get(
  "/dashboard/summary",
  requirePermission("routes:read"),
  validate(schema.listSchema.pick({ body: true, params: true, query: true })),
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await service.dashboardSummary() });
  }),
);

export const routeRouter = router;
