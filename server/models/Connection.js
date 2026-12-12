const mongoose = require("mongoose");

const connectionSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending", index: true },
    message: { type: String, trim: true, maxlength: 300, default: "" },
    // Sorted pair of user ids; guarantees one connection record per pair of students.
    pairKey: { type: String, required: true, unique: true },
    respondedAt: Date,
  },
  { timestamps: true }
);

connectionSchema.index({ requester: 1, status: 1 });
connectionSchema.index({ recipient: 1, status: 1 });

connectionSchema.statics.pairKeyFor = (a, b) => [String(a), String(b)].sort().join(":");

module.exports = mongoose.model("Connection", connectionSchema);
