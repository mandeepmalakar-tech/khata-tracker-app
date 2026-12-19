const mongoose = require("mongoose");
const Entry = require("../models/entry.model");

exports.getSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await Entry.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
          isPaid: false,
        },
      },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
        },
      },
    ]);

    const gave = result.find((r) => r._id === "GAVE");
    const got = result.find((r) => r._id === "GOT");

    const totalToReceive = gave ? gave.total : 0;
    const totalToPay = got ? got.total : 0;

    const netBalance = totalToReceive - totalToPay;

    return res.status(200).json({
        success: true,
        totalToReceive,
        totalToPay, 
        netBalance
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      Message: "Failed to fetch summary. please try again later.",
    });
  }
};



just for streak managed 
------------------------
line 1 
line 2
line 3 
line 4