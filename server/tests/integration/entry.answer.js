const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../src/app");
const Entry = require("../../src/models/entry.model");
const { auth, createParty, createUser } = require("../helpers");

const newId = () => new mongoose.Types.ObjectId().toString();

// user + uski ek party
const setupParty = async () => {
  const { token, userId } = await createUser();
  const partyId = (await createParty(token)).body.party._id;
  return { token, userId, partyId };
};

const postEntry = (token, partyId, overrides = {}) =>
   request(app)
    .post("/api/entries")
    .set(auth(token))
    .send({ party: partyId, type: "GAVE", amount: 50000, ...overrides });

// user + party + ek entry
const setupEntry = async () => {
  const data = await setupParty();
  const entryId = (await postEntry(data.token, data.partyId)).body.entry._id;
  return { ...data, entryId };
};

describe("POST /api/entries", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app)
      .post("/api/entries")
      .send({ party: newId(), type: "GAVE", amount: 50000 });

    expect(res.status).toBe(401);
    expect(await Entry.countDocuments()).toBe(0);
  });

  it("creates an entry and returns 201", async () => {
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

    const res = await postEntry(token, partyId, { user: newId(), isPaid: true });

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

  it("rejects an empty body with 400, not 500", async () => {
    const { token } = createUser();

    const res = await request(app).post("/api/entries").set(auth(token));

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 404 for another user's party", async () => {
    const { partyId } = await setupParty();
    const other = createUser();

    const res = await postEntry(other.token, partyId);

    expect(res.status).toBe(404);
    expect(await Entry.countDocuments()).toBe(0);
  });
});

describe("GET /api/entries", () => {
  const getEntries = (token, query) =>
    request(app).get("/api/entries").query(query).set(auth(token));

  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/entries").query({ party: newId() });

    expect(res.status).toBe(401);
  });

  it("returns only that party's entries, newest date first", async () => {
    const { token, partyId } = await setupParty();
    const otherPartyId = (await createParty(token, { phone: "9876543299" })).body.party._id;
    await postEntry(token, partyId, { amount: 100, date: "2026-12-01" });
    await postEntry(token, partyId, { amount: 200, date: "2026-12-20" });
    await postEntry(token, otherPartyId, { amount: 300 });

    const res = await getEntries(token, { party: partyId });

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.entries.map((e) => e.amount)).toEqual([200, 100]);
  });

  it("paginates the results", async () => {
    const { token, partyId } = await setupParty();
    for (let i = 0; i < 5; i++) await postEntry(token, partyId);

    const res = await getEntries(token, { party: partyId, page: 3, limit: 2 });

    expect(res.body.entries).toHaveLength(1);
    expect(res.body.total).toBe(5);
    expect(res.body.totalPages).toBe(3);
  });

  it("returns 404 for another user's party", async () => {
    const { partyId } = await setupEntry();

    const res = await getEntries(createUser().token, { party: partyId });

    expect(res.status).toBe(404);
  });

  it.each([
    ["an invalid party id", { party: "abc" }],
    ["a missing party id", {}],
  ])("returns 400 for %s", async (_label, query) => {
    const res = await getEntries(createUser().token, query);

    expect(res.status).toBe(400);
  });
});

describe("PATCH /api/entries/:id/paid", () => {
  const pay = (token, id) =>
    request(app).patch(`/api/entries/${id}/paid`).set(auth(token));

  it("returns 401 without a token", async () => {
    const res = await request(app).patch(`/api/entries/${newId()}/paid`);

    expect(res.status).toBe(401);
  });

  it("marks the entry as paid", async () => {
    const { token, entryId } = await setupEntry();

    const res = await pay(token, entryId);

    expect(res.status).toBe(200);
    const saved = await Entry.findById(entryId);
    expect(saved.isPaid).toBe(true);
    expect(saved.paidAt).not.toBeNull();
  });

  it("returns 400 the second time and keeps paidAt", async () => {
    const { token, entryId } = await setupEntry();
    await pay(token, entryId);
    const first = (await Entry.findById(entryId)).paidAt;

    const res = await pay(token, entryId);

    expect(res.status).toBe(400);
    expect((await Entry.findById(entryId)).paidAt).toEqual(first);
  });

  it("returns 404 for another user's entry", async () => {
    const { entryId } = await setupEntry();

    const res = await pay(createUser().token, entryId);

    expect(res.status).toBe(404);
    expect((await Entry.findById(entryId)).isPaid).toBe(false);
  });

  it.each([
    ["an invalid id", "abc", 400],
    ["an id that does not exist", newId(), 404],
  ])("handles %s", async (_label, id, status) => {
    const res = await pay(createUser().token, id);

    expect(res.status).toBe(status);
  });
});

describe("DELETE /api/entries/:id", () => {
  const remove = (token, id) =>
    request(app).delete(`/api/entries/${id}`).set(auth(token));

  it("returns 401 without a token", async () => {
    const res = await request(app).delete(`/api/entries/${newId()}`);

    expect(res.status).toBe(401);
  });

  it("deletes the user's own entry", async () => {
    const { token, entryId } = await setupEntry();

    const res = await remove(token, entryId);

    expect(res.status).toBe(200);
    expect(await Entry.countDocuments()).toBe(0);
  });

  it("does not delete another user's entry", async () => {
    const { entryId } = await setupEntry();

    const res = await remove(createUser().token, entryId);

    expect(res.status).toBe(404);
    expect(await Entry.countDocuments()).toBe(1);
  });

  it.each([
    ["an invalid id", "abc", 400],
    ["an id that does not exist", newId(), 404],
  ])("handles %s", async (_label, id, status) => {
    const res = await remove(createUser().token, id);

    expect(res.status).toBe(status);
  });
});