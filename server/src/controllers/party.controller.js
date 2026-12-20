const Entry = require("../models/entry.model");
const Party = require("../models/party.model");
const Joi = require("joi");
const normalizePhone = require("../utils/phone.util");
const { default: mongoose } = require("mongoose");

// Add-Party Controller
exports.addParty = async (req, res) => {
  const body = req.body || {};
  const preparedBody = {
    ...body,
    ...(body.phone ? { phone: normalizePhone(body.phone) } : {}),
  };

  const schema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    phone: Joi.string()
      .trim()
      .pattern(/^[6-9]\d{9}$/)
      .required()
      .messages({
        "string.pattern.base": "Enter a valid 10-digit mobile number",
      }),
  });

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
    const userId = req.user.id;
    const { name, phone } = value;

    let party;
    try {
      party = await Party.create({ user: userId, name, phone });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          success: false,
          Message: "A party with this phone number already exists.",
        });
      }
      throw err;
    }

    return res.status(201).json({
      success: true,
      Message: "Party added successfully.",
      party,
    });
  } catch (err) {
    console.log(`Add Party Error: ${err}`);
    return res.status(500).json({
      success: false,
      Message: "Failed to add party. Please try again later.",
    });
  }
};

// Get-All Parties Controller
exports.getParties = async (req, res) => {
  const body = req.body || {};
  try {
    const userId = req.user.id;
    // parse the page and limit with default and caps
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);

    const filter = { user: userId };
    const [partyRecords, total] = await Promise.all([
      Party.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Party.countDocuments(filter),
    ]);

    const partyIds = partyRecords.map((party) => party._id);
    let rows = [];

    if (partyIds.length > 0) {
      rows = await Entry.aggregate([
        {
          $match: {
            user: new mongoose.Types.ObjectId(userId),
            isPaid: false,
            party: { $in: partyIds },
          },
        },
        {
          $group: {
            _id: "$party",
            balance: {
              $sum: {
                $cond: [
                  { $eq: ["$type", "GAVE"] },
                  "$amount",
                  { $multiply: ["$amount", -1] },
                ],
              },
            },
          },
        },
      ]);
    }

    const balancesByParty = new Map(
      rows.map((row) => [String(row._id), row.balance]),
    );
    const parties = partyRecords.map((party) => ({
      ...party,
      balance: balancesByParty.get(String(party._id)) ?? 0,
    }));

    return res.status(200).json({
      success: true,
      parties,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.log(`Get Parties Error: ${error}`);
    return res.status(500).json({
      success: false,
      Message: "Failed to fetch parties. Please try again later",
    });
  }
};

// Delete Party with id Controller
exports.deleteParty = async (req, res) => {
  try {
    const { id } = req.params; // which party want to get deleted.
    const userId = req.user.id; // which user want to delete the party.
    // check if party id is valid?
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Party Id.",
      });
    }
    const party = await Party.findOne({
      _id: id,
      user: userId,
    });
    // Either party not found or Party belongs to other person.
    if (!party) {
      return res.status(404).json({
        success: false,
        message: "Party not found.",
      });
    }

    await Entry.deleteMany({ party: id, user: userId });
    await party.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Party deleted successfully.",
    });
  } catch (error) {
    console.log(`Delete Party Error: ${error}`);
    return res.status(500).json({
      success: false,
      message: "Failed to delete party. Please try again later.",
    });
  }
};