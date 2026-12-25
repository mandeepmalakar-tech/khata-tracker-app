const request = require("supertest");
const app = require("../../src/app");
const Party = require("../../src/models/party.model");
const { auth, createParty, createUser } = require("../helpers");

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
    const res = await request(app).delete(
      "/api/parties/507f1f77bcf86cd799439011",
    );

    expect(res.status).toBe(401);
  });

  it("rejects an invalid phone with 400", async () => {
    const { token } = createUser();

    const res = await createParty(token, { phone: "55" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Party.countDocuments()).toBe(0); // kuch save nahi hua
  });

  it("rejects a too short name with 400", async () => {
    const { token } = createUser();

    const res = await createParty(token, { name: "A" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects an empty body with 400, not 500", async () => {
    const { token } = createUser();

    // .send() nahi lagaya, toh Express 5 mein req.body undefined hoga
    const res = await request(app).post("/api/parties").set(auth(token));

    expect(res.status).toBe(400);
  });

  it("allows the same phone for a different user", async () => {
    const a = createUser();
    const b = createUser();

    const resA = await createParty(a.token);
    const resB = await createParty(b.token); // wahi phone, alag user

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
    expect(await Party.countDocuments()).toBe(2);
  });

  it("returns 401 without a token", async () => {
    const res = await request(app)
      .post("/api/parties")
      .send({ name: "Ramesh", phone: "9876543211" });

    expect(res.status).toBe(401);
  });

  it("ignores a user id sent in the body", async () => {
    const { token, userId } = createUser();

    const res = await createParty(token, { user: "64b7f0c2a1d3e4f5a6b7c8d9" });

    expect(res.status).toBe(201);
    expect(res.body.party.user).toBe(userId); // token wala user, body wala nahi
  });

  it("does not allow a user to delete another user's party", async () => {
    const owner = createUser();
    const otherUser = createUser();
    const created = await createParty(owner.token);

    const res = await request(app)
      .delete(`/api/parties/${created.body.party._id}`)
      .set(auth(otherUser.token));

    expect(res.status).toBe(404);
    expect(await Party.countDocuments()).toBe(1);
  });
});
