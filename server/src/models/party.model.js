const mongoose = require("mongoose");

const partySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Party name is required"],
      trim: true,
      minlength: [2, "Party name must be at least 2 characters long"],
      maxlength: [100, "Party name must be at most 100 characters long"],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      required: [true, "Phone number is required"],
      match: [/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"],
    },
  },
  { timestamps: true },
);

partySchema.index({ user: 1, phone: 1 }, { unique: true }); // Ensure unique phone numbers per user

module.exports = mongoose.model("Party", partySchema);
