const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../src/app");
const Entry = require("../../src/models/entry.model");
const { auth, createUser, createParty } = require("../helpers");

const newId = new mongoose.Types.ObjectId().toString();

// user and their one party
const setupParty = async () => {
  const { token, userId } = createUser();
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

