require("dotenv").config();
const User = require("../models/user.model");
const bcrypt = require("bcrypt");
const Joi = require("joi");
const jwt = require("jsonwebtoken");
const redis = require("../config/cache.config");

const normalizePhone = (phone = "") =>
  phone.replace(/\D/g, "").replace(/^(91|0)/, "");

const setAuthCookie = (res, token) => {
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 24 * 60 * 60 * 1000, // 1 day in milliseconds
  });
};

const signToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      email: user.email,
      phone: user.phone,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

// SIGNUP LOGIC (register with email or phone, or both)
exports.signup = async (req, res) => {
  const preparedBody = {
    ...req.body,
    ...(req.body.phone ? { phone: normalizePhone(req.body.phone) } : {}),
  };

  const schema = Joi.object({
    name: Joi.string().trim().min(2).max(60).optional(),
    username: Joi.string().trim().min(3).max(30).alphanum().optional(),
    email: Joi.string().trim().lowercase().email().optional(),
    phone: Joi.string()
      .trim()
      .pattern(/^[6-9]\d{9}$/)
      .optional(),
    password: Joi.string().min(8).required(),
    bio: Joi.string().trim().max(500).optional(),
  }).or("email", "phone");

  const { error, value } = schema.validate(preparedBody, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    return res.status(400).json({
      success: false,
      Message: "Validation Error",
      Error: error.details[0].message,
    });
  }

  try {
    const { name, username, email, phone, bio, password } = value;

    // 1. Plain password first, salt rounds (10) second
    const hashedPassword = await bcrypt.hash(password, 10);

    // 2. Only include defined optional/identifier fields so unique sparse indexes don't collide on undefined
    const userPayload = {
      password: hashedPassword,
      ...(name ? { name } : {}),
      ...(username ? { username } : {}),
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      ...(bio !== undefined ? { bio } : {}),
    };

    let createdUser;
    try {
      createdUser = await User.create(userPayload);
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          success: false,
          Message: "Account with this email or phone already exists",
        });
      }
      throw err;
    }

    const token = signToken(createdUser);
    setAuthCookie(res, token);

    const userResponse = createdUser.toObject();
    delete userResponse.password;

    return res.status(201).json({
      success: true,
      token,
      Message: "User Created Successfully.",
      user: userResponse,
    });
  } catch (err) {
    console.log(`Signup Error: ${err}`);
    return res.status(500).json({
      success: false,
      Message: "Registration failed. Please try again later.",
    });
  }
};

// LOGIN LOGIC (login with email or phone + password)
exports.login = async (req, res) => {
  const preparedBody = {
    ...req.body,
    ...(req.body.phone ? { phone: normalizePhone(req.body.phone) } : {}),
  };

  const schema = Joi.object({
    email: Joi.string().trim().lowercase().email(),
    phone: Joi.string().trim().pattern(/^[6-9]\d{9}$/),
    password: Joi.string().required(),
  }).or("email", "phone");

  const { error, value } = schema.validate(preparedBody, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    return res.status(400).json({
      success: false,
      Message: "Validation Error",
      Error: error.details[0].message,
    });
  }

  try {
    const { email, phone, password } = value;

    // Build $or only from provided identifiers
    const identifierFilters = [];
    if (email) identifierFilters.push({ email });
    if (phone) identifierFilters.push({ phone });

    // If `password` has `select: false` on your User schema, keep `.select("+password")`
    const userExist = await User.findOne({ $or: identifierFilters }).select("+password");

    // Use the exact same generic error & status for missing user or wrong password
    if (!userExist) {
      return res.status(401).json({
        success: false,
        Message: "Invalid credentials",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, userExist.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        Message: "Invalid credentials",
      });
    }

    const token = signToken(userExist);
    setAuthCookie(res, token);

    const userResponse = userExist.toObject();
    delete userResponse.password;

    return res.status(200).json({
      success: true,
      token,
      Message: "User LoggedIn Successfully.",
    });
  } catch (error) {
    console.log(`Login Error: ${error}`);
    return res.status(500).json({
      success: false,
      Message: "Login failed. please try again",
    });
  }
};



// LOGOUT LOGIC
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
};

exports.logout = async (req, res) => {
  try {
    const token = req.token; // middleware ne set kiya
    const ttl = req.user.exp - Math.floor(Date.now() / 1000); // seconds left

    if (ttl > 0) {
      await redis.set(`blacklist:${token}`, "1", "EX", ttl);
    }
    
    res.clearCookie("token", COOKIE_OPTIONS);

    return res.status(200).json({
      message: "Logout Successfully.",
      status: "success",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Logout Failed. Please try again.",
      Error: error.message,
      status: "failed",
    });
  }
};