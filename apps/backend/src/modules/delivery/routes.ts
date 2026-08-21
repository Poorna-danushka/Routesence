import { Router } from "express";
import { asyncHandler } from "../../common/async-handler.js";
import { recordAudit } from "../../common/audit.js";
import { authenticate } from "../../middleware/authenticate.js";
import { requirePermission } from "../../middleware/require-permission.js";
import { validate } from "../../middleware/validate.js";
import * as service from "./service.js";
import * as schema from "./schemas.js";
import { DeliveryStatus } from "@prisma/client";

const router = Router();
router.use(authenticate);

router.get(
  "/deliveries",
  requirePermission("deliveries:read"),
  validate(schema.listSchema),
  asyncHandler(async (req, res) => {
    const data = await service.listDeliveries(
      Number(req.query.page),
      Number(req.query.limit),
      {
        status: req.query.status as DeliveryStatus | undefined,
        customerId: req.query.customerId as string | undefined,
        driverId: req.query.driverId as string | undefined,
        search: req.query.search as string | undefined,
      },
    );
    res.json({ success: true, data });
  }),
);

router.get(
  "/deliveries/:id",
  requirePermission("deliveries:read"),
  validate(schema.byIdSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.getDelivery(String(req.params.id)),
    });
  }),
);

router.post(
  "/deliveries",
  requirePermission("deliveries:create"),
  validate(schema.createSchema),
  asyncHandler(async (req, res) => {
    const delivery = await service.createDelivery(req.body, req.user!.id);
    await recordAudit(req, "create_delivery", "Delivery", delivery.id);
    res.status(201).json({ success: true, data: delivery });
  }),
);

router.patch(
  "/deliveries/:id",
  requirePermission("deliveries:update"),
  validate(schema.updateSchema),
  asyncHandler(async (req, res) => {
    const delivery = await service.updateDelivery(
      String(req.params.id),
      req.body,
    );
    await recordAudit(req, "update_delivery", "Delivery", delivery.id);
    res.json({ success: true, data: delivery });
  }),
);

const changeStatus = asyncHandler(async (req, res) => {
  const delivery = await service.changeDeliveryStatus(
    String(req.params.id),
    req.body.status,
    req.user!.id,
    req.body.note,
  );
  await recordAudit(req, "change_delivery_status", "Delivery", delivery.id, {
    status: delivery.status,
  });
  res.json({ success: true, data: delivery });
});
for (const method of ["post", "patch"] as const) {
  router[method](
    "/deliveries/:id/status",
    requirePermission("deliveries:update"),
    validate(schema.statusSchema),
    changeStatus,
  );
}

router.get(
  "/deliveries/:id/history",
  requirePermission("deliveries:read"),
  validate(schema.byIdSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.listDeliveryHistory(String(req.params.id)),
    });
  }),
);

router.delete(
  "/deliveries/:id",
  requirePermission("deliveries:delete"),
  validate(schema.byIdSchema),
  asyncHandler(async (req, res) => {
    const delivery = await service.deleteDelivery(String(req.params.id));
    await recordAudit(req, "delete_delivery", "Delivery", delivery.id);
    res.json({ success: true, data: delivery });
  }),
);

export const deliveryRouter = router;
