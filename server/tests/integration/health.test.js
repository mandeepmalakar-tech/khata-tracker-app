const request = require("supertest");
const app = require("../../src/app");

describe("setup sanity", () => {
  it("returns 401 for a protected route without a token", async () => {
    const res = await request(app).get("/api/parties");
    expect(res.status).toBe(401);
  });
});