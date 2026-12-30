const request = require("supertest");
const app = require("../../src/app");
const { auth, createParty, createUser } = require("../helpers");

const getSummary = (token) => request(app).get("/api/summary").set(auth(token));

const postEntry = (token, party, type, amount) =>
  request(app)
    .post("/api/entries")
    .set(auth(token))
    .send({ party, type, amount });

describe("GET /api/summary", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/summary");

    expect(res.status).toBe(401);
  });

  it("returns zeros for a user with no entries", async () => {
    const res = await getSummary(createUser().token);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      totalToReceive: 0,
      totalToPay: 0,
      netBalance: 0,
    });
  });

  it("adds up only the user's unpaid entries", async () => {
    const me = createUser();
    const other = createUser();
    const partyId = (await createParty(me.token)).body.party._id;
    const otherPartyId = (await createParty(other.token)).body.party._id;
    await postEntry(me.token, partyId, "GAVE", 50000);
    await postEntry(me.token, partyId, "GAVE", 30000);
    await postEntry(me.token, partyId, "GOT", 12000);
    const paid = await postEntry(me.token, partyId, "GAVE", 20000);
    await request(app)
      .patch(`/api/entries/${paid.body.entry._id}/paid`)
      .set(auth(me.token));
    await postEntry(other.token, otherPartyId, "GAVE", 99999);

    const res = await getSummary(me.token);

    expect(res.body).toMatchObject({
      totalToReceive: 80000,
      totalToPay: 12000,
      netBalance: 68000,
    });
  });
});
