const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    session: { type: mongoose.Schema.Types.ObjectId, ref: "LearningSession", required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000, default: "" },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

reviewSchema.index({ session: 1, reviewer: 1 }, { unique: true });

// Recalculates the reviewee's cached average rating from visible reviews.
reviewSchema.statics.recalculate = async function recalculate(userId) {
  const User = mongoose.model("User");
  const [stats] = await this.aggregate([
    { $match: { reviewee: new mongoose.Types.ObjectId(String(userId)), isHidden: false } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await User.updateOne(
    { _id: userId },
    {
      ratingAverage: stats ? Math.round(stats.avg * 10) / 10 : 0,
      ratingCount: stats ? stats.count : 0,
    }
  );
};

module.exports = mongoose.model("Review", reviewSchema);
