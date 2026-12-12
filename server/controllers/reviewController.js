const Review = require("../models/Review");
const LearningSession = require("../models/LearningSession");
const AppError = require("../utils/AppError");
const { ok, parsePagination, pageMeta } = require("../utils/response");
const { notify } = require("../services/notificationService");

exports.create = async (req, res) => {
  const { sessionId, rating, comment } = req.body;
  const me = String(req.user._id);
  const session = await LearningSession.findById(sessionId);
  if (!session || (String(session.mentor) !== me && String(session.learner) !== me)) {
    throw new AppError("Only participants of a session can review it.", 403);
  }
  if (session.status !== "completed") throw new AppError("You can review a session after it's marked complete.", 400);
  if (await Review.exists({ session: sessionId, reviewer: me })) throw new AppError("You've already reviewed this session.", 409);

  const reviewee = String(session.mentor) === me ? session.learner : session.mentor;
  const review = await Review.create({ session: sessionId, reviewer: me, reviewee, rating, comment });
  await Review.recalculate(reviewee);
  await notify({ recipient: reviewee, sender: me, type: "review", message: `${req.user.name} rated your session ${rating}/5.`, link: `/students/${reviewee}` });
  return ok(res, { review }, "Thanks for your review.", 201);
};

exports.forUser = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const filter = { reviewee: req.params.id, isHidden: false };
  const [reviews, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("reviewer", "name avatar").populate({ path: "session", select: "skill", populate: { path: "skill", select: "name" } }).lean(),
    Review.countDocuments(filter),
  ]);
  return ok(res, { reviews, pagination: pageMeta(page, limit, total) });
};

// Session ids the current user has already reviewed (to hide the review button).
exports.mine = async (req, res) => {
  const reviews = await Review.find({ reviewer: req.user._id }).select("session rating").lean();
  return ok(res, { reviewed: reviews.map((r) => String(r.session)) });
};
