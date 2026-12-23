const request = require("supertest");
const app = require("../../src/app");

describe("party routes", () => {
  it("returns 401 when listing parties without a token", async () => {
    const res = await request(app).get("/api/parties");

    expect(res.status).toBe(401);
  });

  it("returns 401 when creating a party without a token", async () => {
    const res = await request(app)
      .post("/api/parties")
      .send({ name: "Test Party", phone: "9876543210" });

    expect(res.status).toBe(401);
  });

  it("returns 401 when deleting a party without a token", async () => {
    const res = await request(app).delete("/api/parties/507f1f77bcf86cd799439011");

    expect(res.status).toBe(401);
  });
});