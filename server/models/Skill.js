const mongoose = require("mongoose");

// Canonical skill catalogue shared by every student, e.g. "React" in "Web Development".
const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    normalizedName: { type: String, required: true, unique: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "SkillCategory", required: true, index: true },
  },
  { timestamps: true }
);

skillSchema.statics.normalize = (name) => String(name).trim().toLowerCase().replace(/\s+/g, " ");

module.exports = mongoose.model("Skill", skillSchema);
