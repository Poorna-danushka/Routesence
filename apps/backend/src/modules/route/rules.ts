import { RouteStatus, RouteStopStatus } from "@prisma/client";

export const routeTransitions: Record<RouteStatus, readonly RouteStatus[]> = {
  DRAFT: [RouteStatus.PLANNED, RouteStatus.CANCELLED],
  PLANNED: [RouteStatus.IN_PROGRESS, RouteStatus.CANCELLED, RouteStatus.DRAFT],
  IN_PROGRESS: [RouteStatus.COMPLETED, RouteStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionRoute(
  from: RouteStatus,
  to: RouteStatus,
): boolean {
  return routeTransitions[from].includes(to);
}

export function hasContiguousStopOrder(
  stops: Array<{ stopOrder: number }>,
): boolean {
  return stops.every((stop, index) => stop.stopOrder === index + 1);
}

export const stopTransitions: Record<
  RouteStopStatus,
  readonly RouteStopStatus[]
> = {
  PENDING: [
    RouteStopStatus.ARRIVED,
    RouteStopStatus.FAILED,
    RouteStopStatus.SKIPPED,
  ],
  ARRIVED: [RouteStopStatus.DELIVERED, RouteStopStatus.FAILED],
  DELIVERED: [],
  FAILED: [RouteStopStatus.PENDING, RouteStopStatus.SKIPPED],
  SKIPPED: [RouteStopStatus.PENDING],
};

export function canTransitionStop(
  from: RouteStopStatus,
  to: RouteStopStatus,
): boolean {
  return stopTransitions[from].includes(to);
}
