const Notification = require("../models/Notification");
const AppError = require("../utils/AppError");
const { ok, parsePagination, pageMeta } = require("../utils/response");

exports.list = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20 });
  const filter = { recipient: req.user._id };
  if (req.query.unread === "true") filter.isRead = false;
  const [notifications, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("sender", "name avatar").lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);
  return ok(res, { notifications, unread, pagination: pageMeta(page, limit, total) });
};

exports.unreadCount = async (req, res) =>
  ok(res, { unread: await Notification.countDocuments({ recipient: req.user._id, isRead: false }) });

exports.markRead = async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { isRead: true }, { returnDocument: "after" });
  if (!n) throw new AppError("Notification not found.", 404);
  return ok(res, { notification: n });
};

exports.markAllRead = async (req, res) => {
  const r = await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  return ok(res, { updated: r.modifiedCount }, "All notifications marked as read.");
};

exports.remove = async (req, res) => {
  const n = await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
  if (!n) throw new AppError("Notification not found.", 404);
  return ok(res, {}, "Notification deleted.");
};
