import { DeliveryStatus, RouteStatus } from "@prisma/client";
import { HttpError } from "../../common/http-error.js";

export const trackingEventTypes = [
  "STATUS_UPDATE",
  "ARRIVED",
  "DEPARTED",
  "NOTE",
  "ROUTE_STARTED",
  "ROUTE_PAUSED",
  "ROUTE_RESUMED",
  "ROUTE_COMPLETED",
  "DELIVERY_STARTED",
  "DELIVERY_ATTEMPT",
  "DELIVERY_COMPLETED",
  "DELIVERY_FAILED",
  "DELIVERY_SKIPPED",
] as const;

export type TrackingEventType = (typeof trackingEventTypes)[number];

export function validateCoordinates(latitude: number, longitude: number) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new HttpError(
      422,
      "INVALID_COORDINATES",
      "Latitude must be between -90 and 90 and longitude between -180 and 180",
    );
  }
}

export function assertRouteTrackingWritable(status: RouteStatus) {
  const writable: RouteStatus[] = [
    RouteStatus.PLANNED,
    RouteStatus.IN_PROGRESS,
  ];
  if (!writable.includes(status)) {
    throw new HttpError(
      409,
      "ROUTE_TRACKING_NOT_ALLOWED",
      `Tracking mutations are not allowed while the route is ${status}`,
    );
  }
}

export function assertDeliveryTrackingWritable(status: DeliveryStatus) {
  const writable: DeliveryStatus[] = [
    DeliveryStatus.ASSIGNED,
    DeliveryStatus.PICKED_UP,
    DeliveryStatus.IN_TRANSIT,
  ];
  if (!writable.includes(status)) {
    throw new HttpError(
      409,
      "DELIVERY_TRACKING_NOT_ALLOWED",
      `Tracking mutations are not allowed while the delivery is ${status}`,
    );
  }
}
