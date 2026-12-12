const mongoose = require("mongoose");
const { ok } = require("../utils/response");
const { isCloudinaryConfigured } = require("../config/cloudinary");
const { isEmailConfigured } = require("../services/emailService");
const { isAIConfigured } = require("../services/aiService");

const STATES = ["disconnected", "connected", "connecting", "disconnecting"];

exports.health = (_req, res) => {
  const db = STATES[mongoose.connection.readyState] || "unknown";
  res.status(db === "connected" ? 200 : 503);
  return ok(res, {
    status: db === "connected" ? "ok" : "degraded",
    uptime: Math.round(process.uptime()),
    database: db,
    services: { uploads: isCloudinaryConfigured, email: isEmailConfigured, ai: isAIConfigured() },
    timestamp: new Date().toISOString(),
  }, undefined, db === "connected" ? 200 : 503);
};
