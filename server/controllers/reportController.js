const Report = require("../models/Report");
const User = require("../models/User");
const Review = require("../models/Review");
const Resource = require("../models/Resource");
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");

const MODELS = { user: User, review: Review, resource: Resource, message: Message };

exports.create = async (req, res) => {
  const { targetType, targetId, reason, details } = req.body;
  if (targetType === "user" && targetId === String(req.user._id)) throw new AppError("You can't report yourself.", 400);
  const target = await MODELS[targetType].findById(targetId).lean();
  if (!target) throw new AppError("The item you're reporting no longer exists.", 404);
  // Messages can only be reported by a participant of that conversation.
  if (targetType === "message" && !(await Conversation.exists({ _id: target.conversation, participants: req.user._id }))) {
    throw new AppError("The item you're reporting no longer exists.", 404);
  }
  if (await Report.exists({ reporter: req.user._id, targetType, targetId, status: "open" })) {
    throw new AppError("You've already reported this. Our admins are reviewing it.", 409);
  }
  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    reason,
    details,
    history: [{ action: "opened", note: details, by: req.user._id }],
  });
  return ok(res, { report }, "Report submitted. Thanks for keeping SkillConnect safe.", 201);
};

exports.mine = async (req, res) => {
  const reports = await Report.find({ reporter: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  return ok(res, { reports });
};
