const mongoose = require("mongoose");
const Joi = require("joi");
const Entry = require("../models/entry.model");
const Party = require("../models/party.model");

// Add Entry for a party (Controller)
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

// Get all entries of a party (Controller)
exports.getEntries = async (req, res) => {
  try {
    const userId = req.user.id;
    const partyId = req.query.party;

    // validate partyId format
    if (!mongoose.isValidObjectId(partyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid party id.",
      });
    }

    // does this party belongs to this user
    const partyExists = await Party.findOne({ _id: partyId, user: userId });
    if (!partyExists) {
      return res.status(404).json({
        success: false,
        Message: "Party not found.",
      });
    }

    // 3.pagination
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);

    // Fetch the entries
    const filter = { user: userId, party: partyId };
    const [entries, total] = await Promise.all([
      Entry.find(filter)
        .sort({ date: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Entry.countDocuments(filter),
    ]);

    // Response
    return res.status(200).json({
      success: true,
      entries,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.log(`Get Entries Error: ${error}`);
    return res.status(500).json({
      success: false,
      Message: "Failed to fetch entries. Please try again later.",
    });
  }
};

// Update the isPaid status of an entry (Controller)
exports.updateEntry = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;

    // check if id is valid or not
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        Message: "Invalid Entry ID.",
      });
    }

    // Atomic update
    const updatedEntry = await Entry.findOneAndUpdate(
      { _id: id, user: userId, isPaid: false },
      { isPaid: true, paidAt: new Date() },
      { new: true },
    );

    if (!updatedEntry) {
      return res.status(400).json({
        success: false,
        Message: "Entry not found or already paid.",
      });
    }

    return res.status(200).json({
      success: true,
      Message: "Entry updated successfully.",
      entry: updatedEntry,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      Message: "Failed to Update the Entry. please try again later.",
    });
  }
};

// Delete an entry (Controller)
exports.deleteEntry = async (req, res) => {
  try {
    const userId = req.user.id;
    const entryId = req.params.id;

    // check if entryId is valid or not
    if (!mongoose.isValidObjectId(entryId)) {
      return res.status(400).json({
        success: false,
        Message: "Invalid Entry ID.",
      });
    }

    // Delete the Entry
    const deletedEntry = await Entry.findOneAndDelete({
      _id: entryId,
      user: userId,
    });

    if(!deletedEntry){
      return res.status(404).json({
        success: false,
        Message: "Entry not Found!"
      })
    }

    return res.status(200).json({
      success: true,
      Message: "Entry deleted successfully.",
    })

  } catch (error) {
    return res.status(500).json({
      success: false,
      Message: "Failed to Delete the Entry. please try again later.",
    });
  }
};
