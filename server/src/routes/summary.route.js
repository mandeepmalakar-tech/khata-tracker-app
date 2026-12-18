const express = require("express");
const router = express.Router();
const { getSummary } = require("../controllers/summary.controller");
const authMiddleware = require("../middleware/auth.middleware");

// @route  : GET /api/summary
// @desc   : find total to receive and total to pay.
// @access : private
router.get("/", authMiddleware, getSummary);

module.exports = router;