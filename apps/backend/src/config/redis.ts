import { Redis } from "ioredis";
import { env } from "./env.js";
export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
});
export async function connectRedis() {
  await redis.connect();
  await redis.ping();
}
export async function disconnectRedis() {
  await redis.quit();
}
