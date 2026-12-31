const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../src/app");
const Entry = require("../../src/models/entry.model");
const { auth, createUser, createParty } = require("../helpers");

const newId = () => new mongoose.Types.ObjectId().toString();

// user and their one party
const setupParty = async () => {
  const { token, userId } = await createUser();
  const partyId = (await createParty(token)).body.party._id;
  return { token, userId, partyId };
};

const postEntry = (token, partyId, overrides = {}) => {
  return request(app)
    .post("/api/entries")
    .set(auth(token))
    .send({ party: partyId, type: "GAVE", amount: 50000, ...overrides });
};

// user + party + ek entry
const setupEntry = async () => {
  const data = await setupParty();
  const entryId = (await postEntry(data.token, data.partyId)).body.entry._id;
  return { ...data, entryId };
};

// ======== tests are written from here ===========
describe("POST /api/entries", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app)
      .post("/api/entries")
      .send({ party: newId(), type: "GAVE", amount: 30000 });

    expect(res.status).toBe(401);
    expect(await Entry.countDocuments()).toBe(0);
  });

  it("create an entry and return 201", async () => {
    const { token, userId, partyId } = await setupParty();
    const res = await postEntry(token, partyId);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.entry.user).toBe(userId);
    expect(res.body.entry.party).toBe(partyId);
    expect(await Entry.countDocuments({ user: userId })).toBe(1);
  });

  it("ignores user and isPaid sent in the body", async () => {
    const { token, userId, partyId } = await setupParty();

    const res = await postEntry(token, partyId, {
      user: newId(),
      isPaid: true,
    });

    expect(res.status).toBe(201);
    expect(res.body.entry.user).toBe(userId);
    expect(res.body.entry.isPaid).toBe(false);
  });

  it.each([
    ["amount 0", { amount: 0 }],
    ["a decimal amount", { amount: 50.5 }],
    ["a wrong type", { type: "ABC" }],
    ["an invalid party id", { party: "abc" }],
  ])("rejects %s with 400", async (_label, overrides) => {
    const { token, partyId } = await setupParty();
    const res = await postEntry(token, partyId, overrides);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Entry.countDocuments()).toBe(0);
  });
});
