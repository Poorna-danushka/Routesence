import "dotenv/config";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import { logger } from "./common/logger.js";

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: env.FRONTEND_URL, credentials: true },
});
io.on("connection", (socket) => {
  socket.emit("system:ready", { status: "ok" });
});

async function start() {
  await connectDatabase();
  logger.info("Database connected");
  await connectRedis();
  logger.info("Redis connected");
  httpServer.listen(env.PORT, () =>
    logger.info({ port: env.PORT }, "Backend listening"),
  );
}
async function shutdown() {
  io.close();
  httpServer.close();
  await disconnectRedis();
  await disconnectDatabase();
  logger.info("Server shut down");
}
process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());
start().catch((error) => {
  logger.error({ err: error }, "Server startup failed");
  process.exit(1);
});
