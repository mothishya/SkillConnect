const mongoose = require("mongoose");

const TYPES = [
  "connection_request",
  "connection_accepted",
  "connection_rejected",
  "message",
  "session_request",
  "session_accepted",
  "session_rejected",
  "session_rescheduled",
  "session_cancelled",
  "session_completed",
  "session_reminder",
  "review",
  "report_update",
  "system",
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: { type: String, enum: TYPES, required: true },
    message: { type: String, required: true, trim: true, maxlength: 300 },
    link: { type: String, default: "" },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

notificationSchema.statics.TYPES = TYPES;

module.exports = mongoose.model("Notification", notificationSchema);
