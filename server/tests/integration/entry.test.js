const mongoose = require("mongoose");
const entryController = require("../../src/controllers/entry.controller");
const Entry = require("../../src/models/entry.model");
const Party = require("../../src/models/party.model");

jest.mock("../models/entry.model");
jest.mock("../models/party.model");

// Helper to build a fake Express req/res pair
function mockReqRes({
  body = {},
  query = {},
  params = {},
  userId = "user123",
} = {}) {
  const req = { body, query, params, user: { id: userId } };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return { req, res };
}

const VALID_PARTY_ID = new mongoose.Types.ObjectId().toString();
const VALID_ENTRY_ID = new mongoose.Types.ObjectId().toString();
const USER_ID = "user123";

afterEach(() => {
  jest.clearAllMocks();
});

