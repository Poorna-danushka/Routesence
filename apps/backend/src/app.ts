import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { prisma } from "./config/database.js";
import { redis } from "./config/redis.js";
import { logger } from "./common/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { authRouter } from "./modules/auth/routes.js";
import { identityRouter } from "./modules/identity/routes.js";
import { deliveryRouter } from "./modules/delivery/routes.js";
import { routeRouter } from "./modules/route/routes.js";
import { trackingRouter } from "./modules/tracking/routes.js";

export const app = express();
app.use(pinoHttp({ logger }));
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(express.json());
app.get("/api/v1/health", (_req, res) =>
  res.json({ status: "ok", service: "routesense-backend" }),
);
app.get("/api/v1/health/ready", async (_req, res) => {
  const [postgresResult, redisResult] = await Promise.allSettled([
    prisma.$queryRaw`SELECT 1`,
    redis.ping(),
  ]);
  const dependencies = {
    postgres: postgresResult.status === "fulfilled" ? "ok" : "unavailable",
    redis: redisResult.status === "fulfilled" ? "ok" : "unavailable",
  };
  if (postgresResult.status === "rejected") {
    logger.warn(
      { err: postgresResult.reason },
      "PostgreSQL readiness check failed",
    );
  }
  if (redisResult.status === "rejected") {
    logger.warn({ err: redisResult.reason }, "Redis readiness check failed");
  }
  if (dependencies.postgres === "ok" && dependencies.redis === "ok") {
    res.json({
      status: "ok",
      service: "routesense-backend",
      dependencies,
    });
    return;
  }
  res.status(503).json({
    status: "not_ready",
    service: "routesense-backend",
    dependencies,
  });
});
app.use("/api/v1/auth", authRouter);
app.use("/api/v1", identityRouter);
app.use("/api/v1", deliveryRouter);
app.use("/api/v1", routeRouter);
app.use("/api/v1", trackingRouter);
app.use(errorHandler);
