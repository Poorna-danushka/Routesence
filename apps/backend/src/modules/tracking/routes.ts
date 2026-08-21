import { Router } from "express";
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
  "/routes/:id/tracking/events",
  requirePermission("tracking:read"),
  validate(schema.routeEventsListSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.listEvents(
        { routeId: String(req.params.id) },
        Number(req.query.limit),
      ),
    });
  }),
);

router.post(
  "/routes/:id/tracking/events",
  requirePermission("tracking:create"),
  validate(schema.routeEventSchema),
  asyncHandler(async (req, res) => {
    const event = await service.createEvent(
      { routeId: String(req.params.id) },
      req.user!.id,
      req.body,
    );
    await recordAudit(
      req,
      "create_tracking_event",
      "Route",
      String(req.params.id),
      {
        trackingEventId: event.id,
        type: event.type,
      },
    );
    res.status(201).json({ success: true, data: event });
  }),
);

router.get(
  "/routes/:id/tracking/locations",
  requirePermission("tracking:read"),
  validate(schema.routeLocationsListSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.listLocations(
        { routeId: String(req.params.id) },
        Number(req.query.limit),
      ),
    });
  }),
);

router.get(
  "/routes/:id/tracking/location",
  requirePermission("tracking:read"),
  validate(schema.routeEventsListSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.latestLocation({ routeId: String(req.params.id) }),
    });
  }),
);

router.post(
  "/routes/:id/tracking/location",
  requirePermission("tracking:create"),
  validate(schema.routeLocationSchema),
  asyncHandler(async (req, res) => {
    const location = await service.createLocation(
      { routeId: String(req.params.id) },
      req.user!.id,
      req.body,
    );
    await recordAudit(
      req,
      "create_location_ping",
      "Route",
      String(req.params.id),
      {
        locationPingId: location.id,
      },
    );
    res.status(201).json({ success: true, data: location });
  }),
);

router.get(
  "/deliveries/:id/tracking/events",
  requirePermission("tracking:read"),
  validate(schema.deliveryEventsListSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.listEvents(
        { deliveryId: String(req.params.id) },
        Number(req.query.limit),
      ),
    });
  }),
);

router.post(
  "/deliveries/:id/tracking/events",
  requirePermission("tracking:create"),
  validate(schema.deliveryEventSchema),
  asyncHandler(async (req, res) => {
    const event = await service.createEvent(
      { deliveryId: String(req.params.id) },
      req.user!.id,
      req.body,
    );
    await recordAudit(
      req,
      "create_tracking_event",
      "Delivery",
      String(req.params.id),
      { trackingEventId: event.id, type: event.type },
    );
    res.status(201).json({ success: true, data: event });
  }),
);

router.get(
  "/deliveries/:id/tracking/locations",
  requirePermission("tracking:read"),
  validate(schema.deliveryLocationsListSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.listLocations(
        { deliveryId: String(req.params.id) },
        Number(req.query.limit),
      ),
    });
  }),
);

router.get(
  "/deliveries/:id/tracking/location",
  requirePermission("tracking:read"),
  validate(schema.deliveryEventsListSchema),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await service.latestLocation({ deliveryId: String(req.params.id) }),
    });
  }),
);

router.post(
  "/deliveries/:id/tracking/location",
  requirePermission("tracking:create"),
  validate(schema.deliveryLocationSchema),
  asyncHandler(async (req, res) => {
    const location = await service.createLocation(
      { deliveryId: String(req.params.id) },
      req.user!.id,
      req.body,
    );
    await recordAudit(
      req,
      "create_location_ping",
      "Delivery",
      String(req.params.id),
      { locationPingId: location.id },
    );
    res.status(201).json({ success: true, data: location });
  }),
);

export const trackingRouter = router;
