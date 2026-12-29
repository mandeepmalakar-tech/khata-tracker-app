const mongoose = require("mongoose");
const entryController = require("../controllers/entry.controller");
const Entry = require("../models/entry.model");
const Party = require("../models/party.model");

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

describe("entry.controller", () => {
  // ---------------------------------------------------------------------
  // addEntry
  // ---------------------------------------------------------------------
  describe("addEntry", () => {
    test("returns 400 when validation fails (missing required fields)", async () => {
      const { req, res } = mockReqRes({ body: {} });

      await entryController.addEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: "Validation Error",
        }),
      );
      expect(Entry.create).not.toHaveBeenCalled();
    });

    test("returns 400 when type is not GAVE or GOT", async () => {
      const { req, res } = mockReqRes({
        body: { party: VALID_PARTY_ID, type: "OTHER", amount: 100 },
      });

      await entryController.addEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(Entry.create).not.toHaveBeenCalled();
    });

    test("returns 400 when amount is less than 1", async () => {
      const { req, res } = mockReqRes({
        body: { party: VALID_PARTY_ID, type: "GAVE", amount: 0 },
      });

      await entryController.addEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    test("returns 400 when party id is not a valid ObjectId", async () => {
      const { req, res } = mockReqRes({
        body: { party: "not-a-valid-id", type: "GAVE", amount: 100 },
      });

      await entryController.addEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: "Invalid party id.",
        }),
      );
    });

    test("returns 404 when party does not belong to user / does not exist", async () => {
      Party.findOne.mockResolvedValue(null);
      const { req, res } = mockReqRes({
        body: { party: VALID_PARTY_ID, type: "GAVE", amount: 100 },
      });

      await entryController.addEntry(req, res);

      expect(Party.findOne).toHaveBeenCalledWith({
        _id: VALID_PARTY_ID,
        user: USER_ID,
      });
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: "Party not found.",
        }),
      );
      expect(Entry.create).not.toHaveBeenCalled();
    });

    test("creates entry and returns 201 on success", async () => {
      Party.findOne.mockResolvedValue({ _id: VALID_PARTY_ID, user: USER_ID });
      const createdEntry = {
        _id: VALID_ENTRY_ID,
        user: USER_ID,
        party: VALID_PARTY_ID,
        type: "GAVE",
        amount: 500,
      };
      Entry.create.mockResolvedValue(createdEntry);

      const { req, res } = mockReqRes({
        body: {
          party: VALID_PARTY_ID,
          type: "GAVE",
          amount: 500,
          note: "lunch",
        },
      });

      await entryController.addEntry(req, res);

      expect(Entry.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: USER_ID,
          party: VALID_PARTY_ID,
          type: "GAVE",
          amount: 500,
          note: "lunch",
        }),
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, entry: createdEntry }),
      );
    });

    test("ignores extra/unknown fields like isPaid, paidAt, user (stripUnknown)", async () => {
      Party.findOne.mockResolvedValue({ _id: VALID_PARTY_ID, user: USER_ID });
      Entry.create.mockResolvedValue({ _id: VALID_ENTRY_ID });

      const { req, res } = mockReqRes({
        body: {
          party: VALID_PARTY_ID,
          type: "GOT",
          amount: 200,
          isPaid: true,
          paidAt: new Date(),
          user: "someone-else",
        },
      });

      await entryController.addEntry(req, res);

      const createArg = Entry.create.mock.calls[0][0];
      expect(createArg.user).toBe(USER_ID); // taken from token, not spoofable from body
      expect(createArg).not.toHaveProperty("isPaid");
      expect(createArg).not.toHaveProperty("paidAt");
    });

    test("returns 500 when Entry.create throws", async () => {
      Party.findOne.mockResolvedValue({ _id: VALID_PARTY_ID, user: USER_ID });
      Entry.create.mockRejectedValue(new Error("db down"));

      const { req, res } = mockReqRes({
        body: { party: VALID_PARTY_ID, type: "GAVE", amount: 100 },
      });

      await entryController.addEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: false }),
      );
    });
  });

  // ---------------------------------------------------------------------
  // getEntries
  // ---------------------------------------------------------------------
  describe("getEntries", () => {
    test("returns 400 for invalid party id", async () => {
      const { req, res } = mockReqRes({ query: { party: "bad-id" } });

      await entryController.getEntries(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    test("returns 404 when party not found for user", async () => {
      Party.findOne.mockResolvedValue(null);
      const { req, res } = mockReqRes({ query: { party: VALID_PARTY_ID } });

      await entryController.getEntries(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    test("returns paginated entries with defaults (page=1, limit=20)", async () => {
      Party.findOne.mockResolvedValue({ _id: VALID_PARTY_ID, user: USER_ID });

      const entries = [{ _id: "e1" }, { _id: "e2" }];
      const findChain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(entries),
      };
      Entry.find.mockReturnValue(findChain);
      Entry.countDocuments.mockResolvedValue(2);

      const { req, res } = mockReqRes({ query: { party: VALID_PARTY_ID } });

      await entryController.getEntries(req, res);

      expect(findChain.skip).toHaveBeenCalledWith(0); // (page 1 - 1) * limit 20
      expect(findChain.limit).toHaveBeenCalledWith(20);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          entries,
          total: 2,
          page: 1,
          totalPages: 1,
        }),
      );
    });

    test("respects custom page/limit query params", async () => {
      Party.findOne.mockResolvedValue({ _id: VALID_PARTY_ID, user: USER_ID });

      const findChain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      };
      Entry.find.mockReturnValue(findChain);
      Entry.countDocuments.mockResolvedValue(45);

      const { req, res } = mockReqRes({
        query: { party: VALID_PARTY_ID, page: "3", limit: "10" },
      });

      await entryController.getEntries(req, res);

      expect(findChain.skip).toHaveBeenCalledWith(20); // (3 - 1) * 10
      expect(findChain.limit).toHaveBeenCalledWith(10);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ page: 3, totalPages: 5 }),
      );
    });

    test("clamps limit to a max of 50", async () => {
      Party.findOne.mockResolvedValue({ _id: VALID_PARTY_ID, user: USER_ID });
      const findChain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      };
      Entry.find.mockReturnValue(findChain);
      Entry.countDocuments.mockResolvedValue(0);

      const { req, res } = mockReqRes({
        query: { party: VALID_PARTY_ID, limit: "500" },
      });

      await entryController.getEntries(req, res);

      expect(findChain.limit).toHaveBeenCalledWith(50);
    });

    test("clamps page to a minimum of 1", async () => {
      Party.findOne.mockResolvedValue({ _id: VALID_PARTY_ID, user: USER_ID });
      const findChain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      };
      Entry.find.mockReturnValue(findChain);
      Entry.countDocuments.mockResolvedValue(0);

      const { req, res } = mockReqRes({
        query: { party: VALID_PARTY_ID, page: "-5" },
      });

      await entryController.getEntries(req, res);

      expect(findChain.skip).toHaveBeenCalledWith(0);
    });

    test("returns 500 when Entry.find throws", async () => {
      Party.findOne.mockResolvedValue({ _id: VALID_PARTY_ID, user: USER_ID });
      Entry.find.mockImplementation(() => {
        throw new Error("boom");
      });

      const { req, res } = mockReqRes({ query: { party: VALID_PARTY_ID } });

      await entryController.getEntries(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  // ---------------------------------------------------------------------
  // updateEntry
  // ---------------------------------------------------------------------
  describe("updateEntry", () => {
    test("returns 400 for invalid entry id", async () => {
      const { req, res } = mockReqRes({ params: { id: "bad-id" } });

      await entryController.updateEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(Entry.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("marks entry as paid and returns 200 on success", async () => {
      const updated = { _id: VALID_ENTRY_ID, isPaid: true };
      Entry.findOneAndUpdate.mockResolvedValue(updated);

      const { req, res } = mockReqRes({ params: { id: VALID_ENTRY_ID } });

      await entryController.updateEntry(req, res);

      expect(Entry.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: VALID_ENTRY_ID, user: USER_ID, isPaid: false },
        expect.objectContaining({ isPaid: true, paidAt: expect.any(Date) }),
        { new: true },
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, entry: updated }),
      );
    });

    test("returns 400 when entry not found or already paid", async () => {
      Entry.findOneAndUpdate.mockResolvedValue(null);

      const { req, res } = mockReqRes({ params: { id: VALID_ENTRY_ID } });

      await entryController.updateEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: "Entry not found or already paid.",
        }),
      );
    });

    test("returns 500 when findOneAndUpdate throws", async () => {
      Entry.findOneAndUpdate.mockRejectedValue(new Error("db error"));

      const { req, res } = mockReqRes({ params: { id: VALID_ENTRY_ID } });

      await entryController.updateEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  // ---------------------------------------------------------------------
  // deleteEntry
  // ---------------------------------------------------------------------
  describe("deleteEntry", () => {
    test("returns 400 for invalid entry id", async () => {
      const { req, res } = mockReqRes({ params: { id: "bad-id" } });

      await entryController.deleteEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(Entry.findOneAndDelete).not.toHaveBeenCalled();
    });

    test("deletes entry and returns 200 on success", async () => {
      Entry.findOneAndDelete.mockResolvedValue({ _id: VALID_ENTRY_ID });

      const { req, res } = mockReqRes({ params: { id: VALID_ENTRY_ID } });

      await entryController.deleteEntry(req, res);

      expect(Entry.findOneAndDelete).toHaveBeenCalledWith({
        _id: VALID_ENTRY_ID,
        user: USER_ID,
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: "Entry deleted successfully.",
        }),
      );
    });

    test("returns 404 when entry not found (wrong user or already deleted)", async () => {
      Entry.findOneAndDelete.mockResolvedValue(null);

      const { req, res } = mockReqRes({ params: { id: VALID_ENTRY_ID } });

      await entryController.deleteEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: "Entry not Found!",
        }),
      );
    });

    test("returns 500 when findOneAndDelete throws", async () => {
      Entry.findOneAndDelete.mockRejectedValue(new Error("db error"));

      const { req, res } = mockReqRes({ params: { id: VALID_ENTRY_ID } });

      await entryController.deleteEntry(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
