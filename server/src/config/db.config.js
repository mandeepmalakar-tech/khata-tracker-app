// connect to MongoDB
const mongoose = require("mongoose");

// ============= DATABASE CONNECTION =============
const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.log(
        `Critical Error: MONGO_URI is not defined in the environment variables.`,
      );
      process.exit(1);
    }
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`Mongodb Connected Successfully at ${conn.connection.host}✅`);
  } catch (error) {
    console.error(`Mongodb Connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;