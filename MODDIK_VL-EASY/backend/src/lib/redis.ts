import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    if (times > 5) return null;
    return Math.min(times * 200, 2000);
  },
  lazyConnect: false,
});

let redisAvailable = true;

redis.on("connect", () => {
  redisAvailable = true;
  console.log("[redis] connected");
});

redis.on("error", (err) => {
  redisAvailable = false;
  console.error("[redis] connection error:", err.message);
});

redis.on("close", () => {
  redisAvailable = false;
  console.warn("[redis] connection closed");
});

export function isRedisAvailable(): boolean {
  return redisAvailable && redis.status === "ready";
}

export default redis;
