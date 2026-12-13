const mongoose = require("mongoose");
const Joi = require("joi");
const Entry = require("../models/entry.model");
const Party = require("../models/party.model");

// Add Entry Controller
exports.addEntry = async (req, res) => {
  const schema = Joi.object({
    party: Joi.string().required(),
    type: Joi.string().valid("GAVE", "GOT").required(),
    amount: Joi.number().integer().min(1).required(), // paise mein
    note: Joi.string().trim().max(500).allow("").optional(),
    date: Joi.date().optional(),
    dueDate: Joi.date().optional(),
  });

  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true, // user, isPaid, paidAt jaisi fields yahin hat jayengi
  });

  if (error) {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      error: error.details[0].message,
    });
  }

  try {
    const userId = req.user.id; // token se, body se kabhi nahi
    const { party: partyId, type, amount, note, date, dueDate } = value;

    // 1. Party id ka format theek hai?
    if (!mongoose.isValidObjectId(partyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid party id.",
      });
    }

    // 2. Party isi user ki hai?
    const partyExists = await Party.findOne({ _id: partyId, user: userId });
    if (!partyExists) {
      return res.status(404).json({
        success: false,
        message: "Party not found.",
      });
    }

    // 3. Entry banao (isPaid, paidAt model ke defaults se aayenge)
    const entry = await Entry.create({
      user: userId,
      party: partyId,
      type,
      amount,
      note,
      date,
      dueDate,
    });

    // 4. Success
    return res.status(201).json({
      success: true,
      message: "Entry added successfully.",
      entry,
    });
  } catch (err) {
    console.log(`Add Entry Error: ${err}`);
    return res.status(500).json({
      success: false,
      message: "Failed to add entry. Please try again later.",
    });
  }
};