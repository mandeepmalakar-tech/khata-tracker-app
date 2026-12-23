const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");

exports.createUser = () => {
  const userId = new mongoose.Types.ObjectId().toString();
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  return { userId, token };
};

exports.auth = (token) => ({ Authorization: `Bearer ${token}` });

exports.createParty = (token, overrides = {}) =>
  request(app)
    .post("/api/parties")
    .set(exports.auth(token))
    .send({ name: "Ramesh", phone: "9876543211", ...overrides });