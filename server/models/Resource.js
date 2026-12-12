const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 600, default: "" },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "SkillCategory", required: true, index: true },
    kind: { type: String, enum: ["file", "link"], required: true },
    url: { type: String, required: true },
    publicId: String,
    fileName: String,
    mimeType: String,
    size: Number,
    visibility: { type: String, enum: ["public", "connections", "private"], default: "public" },
    downloads: { type: Number, default: 0 },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

resourceSchema.index({ title: "text", description: "text" });

module.exports = mongoose.model("Resource", resourceSchema);
