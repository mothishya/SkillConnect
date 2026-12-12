const mongoose = require("mongoose");

const STATUS = ["pending", "accepted", "rejected", "cancelled", "completed"];

const learningSessionSchema = new mongoose.Schema(
  {
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    skill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill", required: true },
    description: { type: String, trim: true, maxlength: 600, default: "" },
    // Stored in UTC. `timezone` is the requester's IANA zone, kept for display.
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, min: 15, max: 240, default: 60 },
    timezone: { type: String, default: "UTC" },
    meetingLink: { type: String, trim: true, default: "" },
    status: { type: String, enum: STATUS, default: "pending" },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    cancelReason: { type: String, trim: true, maxlength: 300, default: "" },
    rescheduleHistory: [{ from: Date, to: Date, by: mongoose.Schema.Types.ObjectId, at: Date }],
    completedAt: Date,
    reminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

learningSessionSchema.index({ mentor: 1, scheduledAt: 1 });
learningSessionSchema.index({ learner: 1, scheduledAt: 1 });
learningSessionSchema.index({ status: 1, scheduledAt: 1, reminderSent: 1 });

learningSessionSchema.virtual("endsAt").get(function endsAt() {
  return new Date(this.scheduledAt.getTime() + this.durationMinutes * 60000);
});
learningSessionSchema.set("toJSON", { virtuals: true });

learningSessionSchema.statics.STATUS = STATUS;

module.exports = mongoose.model("LearningSession", learningSessionSchema);
