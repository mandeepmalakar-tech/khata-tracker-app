const express = require("express");
const router = express.Router();
const {
  addEntry
} = require("../controllers/entry.controller");
const authMiddleware = require("../middleware/auth.middleware");

// @route    : POST /api/entries
// @desc     : Add Entry
// @access   : Private
router.post("/", authMiddleware, addEntry);

module.exports = router;
