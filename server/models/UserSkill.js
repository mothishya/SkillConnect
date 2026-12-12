const mongoose = require("mongoose");

const PROFICIENCY = ["beginner", "intermediate", "advanced", "expert"];

const userSkillSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    skill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill", required: true },
    type: { type: String, enum: ["offer", "want"], required: true },
    proficiency: { type: String, enum: PROFICIENCY, default: "beginner" },
    yearsOfExperience: { type: Number, min: 0, max: 40, default: 0 },
    description: { type: String, trim: true, maxlength: 400, default: "" },
  },
  { timestamps: true }
);

userSkillSchema.index({ user: 1, skill: 1, type: 1 }, { unique: true });
userSkillSchema.index({ skill: 1, type: 1, proficiency: 1 });

userSkillSchema.statics.PROFICIENCY = PROFICIENCY;

module.exports = mongoose.model("UserSkill", userSkillSchema);
