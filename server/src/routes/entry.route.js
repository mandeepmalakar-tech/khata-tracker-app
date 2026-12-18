const express = require("express");
const router = express.Router();
const {
  addEntry, getEntries,
  updateEntry,
  deleteEntry
} = require("../controllers/entry.controller");
const authMiddleware = require("../middleware/auth.middleware");

// @route    : POST /api/entries
// @desc     : Add Entry
// @access   : Private
router.post("/", authMiddleware, addEntry);

// @route    : GET /api/entries
// @desc     : Get Entries
// @access   : Private
router.get("/", authMiddleware, getEntries);

// @route    : PATCH /api/entries
// @desc     : Update Entries
// @access   : Private
router.patch("/:id/paid", authMiddleware, updateEntry);

// @route    : DELETE /api/entries
// @desc     : Delete Entries
// @access   : Private
router.delete("/:id", authMiddleware, deleteEntry);

module.exports = router;
