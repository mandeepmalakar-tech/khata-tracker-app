const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../src/app");
const Entry = require("../../src/models/entry.model");
const Party = require("../../src/models/party.model");
const { auth, createParty, createUser } = require("../helpers");

// Randomly generates 24  characters long id same like MongoDB in Database
const newId = () => new mongoose.Types.ObjectId().toString();

describe("POST /api/parties", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app)
      .post("/api/parties")
      .send({ name: "Subham", phone: "9876543211" });

    expect(res.status).toBe(401);
    expect(await Party.countDocuments()).toBe(0);
  });

  it("creates a party with a normalized phone and returns 201", async () => {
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

  it("allows the same phone for a different user", async () => {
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
    const { token } = createUser();
    const res = await createParty(token, overrides);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Party.countDocuments()).toBe(0);
  });

  it("rejects an empty body with 400, not 500", async () => {
    const { token } = createUser();
    const res = await request(app).post("/api/parties").set(auth(token));

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("ignores a user id sent in the body", async () => {
    const { token, userId } = createUser();
    const res = await createParty(token, { user: newId() });

    expect(res.status).toBe(201);
    expect(res.body.party.user).toBe(userId);
  });
});

describe("GET /api/parties", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/parties");

    expect(res.status).toBe(401);
  });

  it("returns only the logged-in user's parties", async () => {
    const a = createUser();
    const b = createUser();
    await createParty(a.token, { phone: "9876543201" });
    await createParty(a.token, { phone: "9876543202" });
    await createParty(b.token, { phone: "9876543203" });

    const res = await request(app).get("/api/parties").set(auth(a.token));

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.parties).toHaveLength(2);
    expect(res.body.parties.every((p) => p.user === a.userId)).toBe(true);
  });

  it("returns an empty list for a new user", async () => {
    const { token } = createUser();
    const res = await request(app).get("/api/parties").set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.parties).toEqual([]);
    expect(res.body.total).toBe(0);
  });

  it("paginates the results", async () => {
    const { token } = createUser();
    for (let i = 0; i < 5; i++) {
      await createParty(token, { phone: `987654320${i}` });
    }

    const res = await request(app)
      .get("/api/parties")
      .query({ page: 3, limit: 2 })
      .set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.parties).toHaveLength(1);
    expect(res.body.total).toBe(5);
    expect(res.body.totalPages).toBe(3);
  });
});

describe("DELETE /api/parties/:id", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).delete(`/api/parties/${newId()}`);

    expect(res.status).toBe(401);
  });

  it("deletes the user's own party and returns 200", async () => {
    const { token } = createUser();
    const created = await createParty(token);

    const res = await request(app)
      .delete(`/api/parties/${created.body.party._id}`)
      .set(auth(token));

    expect(res.status).toBe(200);
    expect(await Party.countDocuments()).toBe(0);
  });

  it("does not let a user delete another user's party", async () => {
    const owner = createUser();
    const other = createUser();
    const created = await createParty(owner.token);

    const res = await request(app)
      .delete(`/api/parties/${created.body.party._id}`)
      .set(auth(other.token));

    expect(res.status).toBe(404);
    expect(await Party.countDocuments()).toBe(1);
  });

  it.each([
    ["an invalid id", "abc", 400],
    ["an id that does not exist", newId(), 404],
  ])("handles %s", async (_label, id, status) => {
    const { token } = createUser();

    const res = await request(app)
      .delete(`/api/parties/${id}`)
      .set(auth(token));

    expect(res.status).toBe(status);
    expect(res.body.success).toBe(false);
  });

  it("deletes the entries of a deleted party", async () => {
    const { token } = createUser();
    // Party 1
    const party1 = await createParty(token, { phone: "9876543210" });
    const party1ID = party1.body.party._id;

    // Party 2
    const party2 = await createParty(token, { phone: "9876543220" });
    const party2ID = party2.body.party._id;

    // create the Entry for Party1
    await request(app)
      .post("/api/entries")
      .set(auth(token))
      .send({ party: party1ID, type: "GAVE", amount: 50000 });

    // create the Entry for Party2
    await request(app)
    .post("/api/entries")
    .set(auth(token))
    .send({
      party: party2ID,
      type: "GAVE",
      amount: 80000,
    });

    // check entries count before delete
    expect(await Entry.countDocuments({ party: party1ID })).toBe(1);
    expect(await Entry.countDocuments({ party: party2ID })).toBe(1);

    // delete the party1
    const res = await request(app)
      .delete(`/api/parties/${party1ID}`)
      .set(auth(token));

    expect(res.status).toBe(200);
    expect(await Entry.countDocuments({ party: party1ID })).toBe(0);
    expect(await Entry.countDocuments({ party: party2ID })).toBe(1);
  });
});
