const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../src/app");
const Entry = require("../../src/models/entry.model");
const Party = require("../../src/models/party.model");
const { auth, createParty, createUser } = require("../helpers");

const newId = () => new mongoose.Types.ObjectId().toString();

describe("POST /api/parties", () => {
  it("return 401 without a token", async () => {
    const res = await request(app)
      .post("/api/parties")
      .send({ name: "Subham", phone: "9876543211" });

    expect(res.status).toBe(401);
    expect(await Party.countDocuments()).toBe(0);
  });

  it("create a party with normalize phone and return 201", async () => {
    const { token, userId } = createUser();
    const res = await createParty(token, { phone: "+91 95085 91196" });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.party.phone).toBe("9508591196");
    expect(await Party.countDocuments({ user: userId })).toBe(1);
  });

  it("rejects a duplicate phone for the same user with 409", async () => {
    const { token } = createUser();
    await createParty(token);

    const res = await createParty(token);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(await Party.countDocuments()).toBe(1);
  });

  it("allow the same phone for a different user", async () => {
    const a = createUser();
    const b = createUser();

    const resA = await createParty(a.token);
    const resB = await createParty(b.token);

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
    expect(await Party.countDocuments()).toBe(2);
  });

  it.each([
    ["an invalid phone", { phone: "55" }],
    ["a too short name", { name: "A" }],
  ])("rejects %s with 400", async (_label, overrides) => {
    // console.log(_label, overrides);
    const { token } = createUser();
    const res = await createParty(token, overrides);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Party.countDocuments()).toBe(0);
  });

  it("reject an empty body with 400, not 500", async () => {
    const { token } = createUser();
    const res = await request(app).post("/api/parties").set(auth(token));

    expect(res.status).toBe(400);
  });

  it("ignores a user id sent in the body", async () => {
    const { token, userId } = createUser();
    const res = await createParty(token, { user: newId() });

    expect(res.status).toBe(201);
    expect(res.body.party.user).toBe(userId);
  });
});
