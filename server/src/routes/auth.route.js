const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const { signup, login, logout } = require("../controllers/auth.controller");

// @route      POST /api/auth/signup
// @desc       Register a new user
// @access     Public
router.post("/signup", signup);

// @route      POST /api/auth/login
// @desc       Login User
// @access     Public
router.post("/login", login);

// @route      POST /api/auth/logout
// @desc       Logout User
// @access     Private
router.post("/logout", authMiddleware, logout);

// export the router to be used in app.js
module.exports = router;
