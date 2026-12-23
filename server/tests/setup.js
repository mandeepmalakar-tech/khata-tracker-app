process.env.JWT_SECRET = "test_secret";

const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Redis ek bahari cheez hai, uski nakli copy lagate hain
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

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  // unique indexes ban jayein, warna "duplicate pe 409" wala test kabhi-kabhi fail hoga
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}, 120000);

afterEach(async () => {
  // har test ke baad data saaf, taaki tests ek doosre pe depend na karein
  await Promise.all(
    Object.values(mongoose.connection.collections).map((c) => c.deleteMany({}))
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});