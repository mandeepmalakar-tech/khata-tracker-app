const express = require("express");
const router = express.Router();
const {addParty, getParties} = require("../controllers/party.controller")
const authMiddleware = require("../middleware/auth.middleware");

// @route    : POST /api/parties
// @desc     : Add a new Party
// @access   : Private
router.post("/", authMiddleware, addParty);

// @route    : GET /api/parties
// @desc     : List all the parties of login user
// @access   : Private
router.get("/", authMiddleware, getParties);

module.exports = router;
