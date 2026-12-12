const mongoose = require("mongoose");
const logger = require("../utils/logger");

mongoose.set("strictQuery", true);

async function connectDB(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
    logger.info(`MongoDB connected (${mongoose.connection.name})`);
  } catch (error) {
    logger.error(`MongoDB connection failed: ${error.message}`);
    logger.error(
      "Check MONGO_URI, your Atlas Network Access IP allowlist, and the database user's password."
    );
    throw error;
  }
  mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
  mongoose.connection.on("reconnected", () => logger.info("MongoDB reconnected"));
}

module.exports = connectDB;
