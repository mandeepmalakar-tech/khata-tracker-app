const express = require("express");
const router = express.Router();
const {
  addParty,
  getParties,
  deleteParty,
} = require("../controllers/party.controller");
const authMiddleware = require("../middleware/auth.middleware");

// @route    : POST /api/parties
// @desc     : Add a new Party
// @access   : Private
router.post("/", authMiddleware, addParty);

// @route    : GET /api/parties
// @desc     : List all the parties of login user
// @access   : Private
router.get("/", authMiddleware, getParties);

// @route    : DELETE /api/parties/:id
// @desc     : Delete a party by ID
// @access   : Private
router.delete("/:id", authMiddleware, deleteParty);

module.exports = router;
