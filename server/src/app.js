require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();
const cookieParser = require("cookie-parser");
const connectDB = require("./config/db.config");
const authRoutes = require("./routes/auth.route");
const partyRoutes = require("./routes/party.route");
const entryRoutes = require("./routes/entry.route");
const summaryRoutes = require("./routes/summary.route");

// ======== MIDDLEWARES =========
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

// ======== CHECK JWT_SECRET ======
if(!process.env.JWT_SECRET){
    console.error("FATAL ERROR: JWT_SECRET not configured");
    process.exit(1);
}

// ======== DATABASE CONNECTION ======
if (process.env.NODE_ENV !== "test") {
  connectDB();
}

// ======== ROUTES ==========
app.use("/api/auth", authRoutes);
app.use("/api/parties", partyRoutes);
app.use("/api/entries", entryRoutes);
app.use("/api/summary", summaryRoutes);

module.exports = app;