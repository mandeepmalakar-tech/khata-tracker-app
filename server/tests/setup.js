process.env.JWT_SECRET = "test_secret";

const mongoose = require("mongoose");
const TEST_DB_URI = "mongodb://127.0.0.1:27017/khata_tracker_test";

jest.mock("../src/config/cache.config", () => {
  const store = new Map();
  return {
    get: jest.fn(async (key) => store.get(key) ?? null),
    set: jest.fn(async (key, value) => {
      store.set(key, value);
      return "OK";
    }),
  };
});

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI, {
    serverSelectionTimeoutMS: 5000,
    runtimeAdapters: { os: require("os") }, // Jest + mongodb driver bug ka workaround
  });
  const models = Object.values(mongoose.models);
  await Promise.all(models.map((m) => m.init()));
  await mongoose.connection.dropDatabase();
  await Promise.all(models.map((m) => m.createIndexes()));
}, 30000);

afterEach(async () => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})),
  );
});

afterAll(async () => {
  await mongoose.disconnect();
});
