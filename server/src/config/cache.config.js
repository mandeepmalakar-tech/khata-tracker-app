const Redis = require("ioredis");

if (process.env.NODE_ENV === "test") {
  module.exports = {
    get: async () => null,
    set: async () => "OK",
    del: async () => 1,
  };
} else {
  const redisClient = new Redis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    username: process.env.REDIS_USERNAME || "default",
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: 3,
  });

  redisClient.on("connect", () => {
    console.log("Redis Connected✅");
  });

  redisClient.on("ready", () => {
    console.log("Redis Ready✅");
  });

  redisClient.on("error", (err) => {
    console.log("Redis Error❌ ", err);
  });

  module.exports = redisClient;
}