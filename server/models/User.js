const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const { Schema } = mongoose;

const fileSchema = new Schema(
  { url: String, publicId: String },
  { _id: false }
);

const certificateSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    issuer: { type: String, trim: true, maxlength: 120, default: "" },
    url: { type: String, required: true },
    publicId: String,
  },
  { timestamps: true }
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ["student", "admin", "superadmin"], default: "student", index: true },
    status: { type: String, enum: ["active", "suspended"], default: "active", index: true },
    isEmailVerified: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0, select: false },

    avatar: { type: fileSchema, default: () => ({}) },
    college: { type: String, trim: true, default: "", maxlength: 120 },
    department: { type: String, trim: true, default: "", maxlength: 120 },
    yearOfStudy: { type: Number, min: 1, max: 6 },
    registrationNumber: { type: String, trim: true, default: "", maxlength: 40 },
    bio: { type: String, trim: true, default: "", maxlength: 600 },
    experienceLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced", "expert", ""],
      default: "",
    },
    learningPreferences: { type: String, trim: true, default: "", maxlength: 300 },
    achievements: { type: [{ type: String, trim: true, maxlength: 160 }], default: [] },
    certificates: { type: [certificateSchema], default: [] },
    links: {
      github: { type: String, trim: true, default: "" },
      linkedin: { type: String, trim: true, default: "" },
      portfolio: { type: String, trim: true, default: "" },
    },
    availability: { type: String, trim: true, default: "", maxlength: 160 },

    settings: {
      profileVisibility: { type: String, enum: ["public", "connections", "private"], default: "public" },
      showEmail: { type: Boolean, default: false },
      showRegistrationNumber: { type: Boolean, default: false },
      notifications: {
        connections: { type: Boolean, default: true },
        messages: { type: Boolean, default: true },
        sessions: { type: Boolean, default: true },
        reviews: { type: Boolean, default: true },
      },
      email: {
        sessions: { type: Boolean, default: true },
        connections: { type: Boolean, default: false },
      },
    },

    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    lastActiveAt: { type: Date, default: Date.now },
    deletionRequestedAt: Date,
    aiUsage: { day: String, count: { type: Number, default: 0 } },
  },
  { timestamps: true }
);

userSchema.index({ name: "text", bio: "text", college: "text", department: "text" });
userSchema.index({ department: 1, college: 1 });
userSchema.index({ ratingAverage: -1 });

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.virtual("profileCompletion").get(function profileCompletion() {
  const checks = [
    this.name,
    this.avatar && this.avatar.url,
    this.college,
    this.department,
    this.yearOfStudy,
    this.bio && this.bio.length >= 30,
    this.availability,
    this.links && (this.links.github || this.links.linkedin || this.links.portfolio),
    this.experienceLevel,
    this.achievements && this.achievements.length,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
});

userSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.aiUsage;
    delete ret.__v;
    delete ret.id;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
