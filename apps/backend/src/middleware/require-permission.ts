import type { RequestHandler } from "express";
import { HttpError } from "../common/http-error.js";

export const requirePermission =
  (permission: string): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) {
      next(new HttpError(401, "UNAUTHORIZED", "Authentication is required"));
      return;
    }
    if (
      !req.user.permissions.includes(permission) &&
      !req.user.permissions.includes("*:*")
    ) {
      next(
        new HttpError(
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action",
        ),
      );
      return;
    }
    next();
  };
