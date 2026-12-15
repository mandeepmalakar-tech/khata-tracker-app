const express = require("express");
const router = express.Router();
const {
  addEntry, getEntries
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

module.exports = router;
