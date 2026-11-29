require("dotenv").config();
const User = require("../models/user.model");
const bcrypt = require("bcrypt");
const Joi = require("joi");
const jwt = require("jsonwebtoken");
const redis = require("../config/cache");

// SIGNUP LOGIC
exports.signup = async (req, res) => {
  // validate the incoming request data
  const schema = Joi.object({
    username: Joi.string().required().min(3).max(30).alphanum(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    phone: Joi.string().trim().required().pattern(/^[6-9]\d{9}$/),
    bio: Joi.string().max(500).optional(),
  });

  const { error } = schema.validate(req.body);

  if (error) {
    return res.status(400).json({
      Message: "Validation Error",
      Error: error.details[0].message,
    });
  }

  try {
    const { username, email, bio, password } = req.body;

    // hash the user password before storing
    const hashedPassword = await bcrypt.hash(10, password);
    let createdUser;
    try {
      createdUser = await User.create({
        username,
        email,
        password: hashedPassword,
        bio,
      });
    } catch (err) {
      // handle duplicate username and error
      if (err.code === 11000) {
        return res.status(400).json({
          Message: "User or Email already exists",
        });
      }
      // throw the error if it is not a duplicate key error
      throw err;
    }

    // generate a JWT token for the user
    const token = jwt.sign(
      {
        id: createdUser._id,
        email: createdUser.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    // set cookie to browser with security options by res.cookie method
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production", // HTTP only in production
      sameSite: "strict", // CSRF Protection
      maxAge: 24 * 60 * 60 * 1000, // 1day in millisecond
    });

    // prepare user response without the password
    const userResponse = createdUser.toObject();
    delete userResponse.password;

    // send the success response and token with user data using res.json method
    return res.status(201).json({
      Message: "User Created Successfully.",
      user: userResponse,
    });
  } catch (err) {
    // Log error for debugging purpose
    console.log(`Signup Error: ${err}`);
    // send generic message to the client
    return res.status(500).json({
      Message: "Registration failed. Please try again later.",
    });
  }
};

// LOGIN LOGIC
exports.login = async (req, res) => {};

// LOGOUT LOGIC (also use blacklisting concept here)
exports.logout = async (req, res) => {};
