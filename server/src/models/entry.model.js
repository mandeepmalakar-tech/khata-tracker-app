const mongoose = require("mongoose");

const entrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },
    party: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Party",
      required: [true, "Party is required"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [1, "Amount must be at least 1 paisa"],
      validate: {
        validator: Number.isInteger,
        message: "Amount must be a whole number (in paise)",
      },
    },
    type: {
      type: String,
      enum: {
        values: ["GAVE", "GOT"],
        message: "Type must be either 'GAVE' or 'GOT'",
      },
      required: [true, "Type is required"],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, "Note must be at most 500 characters long"],
      default: "",
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

entrySchema.index({ user: 1, party: 1, date: -1 });

module.exports = mongoose.model("Entry", entrySchema);
