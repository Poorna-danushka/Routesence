import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { logger } from "../common/logger.js";
import { HttpError } from "../common/http-error.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  void next;
  logger.error({ err: error }, "Unhandled request error");
  if (error instanceof HttpError) {
    res.status(error.statusCode).json({
      success: false,
      error: { code: error.code, message: error.message },
    });
    return;
  }
  if (error instanceof z.ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: error.issues,
      },
    });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const status =
      error.code === "P2025"
        ? 404
        : error.code === "P2002" || error.code === "P2034"
          ? 409
          : 400;
    res.status(status).json({
      success: false,
      error: {
        code: error.code,
        message:
          status === 409
            ? error.code === "P2034"
              ? "The record changed during the operation; reload and try again"
              : "A record with this value already exists"
            : "Database operation failed",
      },
    });
    return;
  }
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message:
        process.env.NODE_ENV === "production"
          ? "An unexpected error occurred"
          : error instanceof Error
            ? error.message
            : "An unexpected error occurred",
    },
  });
};
