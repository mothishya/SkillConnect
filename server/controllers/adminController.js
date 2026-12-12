const User = require("../models/User");
const Skill = require("../models/Skill");
const SkillCategory = require("../models/SkillCategory");
const UserSkill = require("../models/UserSkill");
const Connection = require("../models/Connection");
const LearningSession = require("../models/LearningSession");
const Review = require("../models/Review");
const Resource = require("../models/Resource");
const Message = require("../models/Message");
const Report = require("../models/Report");
const AuditLog = require("../models/AuditLog");
const AppError = require("../utils/AppError");
const { ok, parsePagination, pageMeta, escapeRegex } = require("../utils/response");
const { notify } = require("../services/notificationService");

const log = (actor, action, targetType, targetId, note = "") =>
  AuditLog.create({ actor, action, targetType, targetId, note }).catch(() => {});

exports.stats = async (_req, res) => {
  const now = new Date();
  const weekAgo = new Date(now - 7 * 86400000);
  const [students, active, suspended, admins, connections, pendingConnections, sessions, completed, reviews, resources, openReports, skills, deletionRequests] =
    await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "student", lastActiveAt: { $gte: weekAgo } }),
      User.countDocuments({ status: "suspended" }),
      User.countDocuments({ role: { $in: ["admin", "superadmin"] } }),
      Connection.countDocuments({ status: "accepted" }),
      Connection.countDocuments({ status: "pending" }),
      LearningSession.countDocuments(),
      LearningSession.countDocuments({ status: "completed" }),
      Review.countDocuments(),
      Resource.countDocuments(),
      Report.countDocuments({ status: "open" }),
      Skill.countDocuments(),
      User.countDocuments({ deletionRequestedAt: { $exists: true } }),
    ]);

  const since = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [signups, sessionTrend, topSkills, categoryMix] = await Promise.all([
    User.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } }, n: { $sum: 1 } } }]),
    LearningSession.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } }, n: { $sum: 1 } } }]),
    UserSkill.aggregate([
      { $match: { type: "offer" } },
      { $group: { _id: "$skill", n: { $sum: 1 } } },
      { $sort: { n: -1 } },
      { $limit: 6 },
      { $lookup: { from: "skills", localField: "_id", foreignField: "_id", as: "skill" } },
      { $project: { name: { $arrayElemAt: ["$skill.name", 0] }, n: 1 } },
    ]),
    UserSkill.aggregate([
      { $lookup: { from: "skills", localField: "skill", foreignField: "_id", as: "s" } },
      { $unwind: "$s" },
      { $group: { _id: "$s.category", n: { $sum: 1 } } },
      { $lookup: { from: "skillcategories", localField: "_id", foreignField: "_id", as: "c" } },
      { $project: { name: { $arrayElemAt: ["$c.name", 0] }, n: 1 } },
      { $sort: { n: -1 } },
    ]),
  ]);
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const pick = (arr) => (arr.find((x) => x._id.y === d.getFullYear() && x._id.m === d.getMonth() + 1) || {}).n || 0;
    months.push({ month: d.toLocaleString("en", { month: "short" }), signups: pick(signups), sessions: pick(sessionTrend) });
  }
  return ok(res, {
    stats: { students, active, suspended, admins, connections, pendingConnections, sessions, completed, reviews, resources, openReports, skills, deletionRequests },
    trend: months,
    topSkills: topSkills.map((s) => ({ name: s.name, students: s.n })),
    categoryMix: categoryMix.map((c) => ({ name: c.name || "Other", count: c.n })),
  });
};

exports.users = async (req, res) => {
  const q = req.validatedQuery;
  const { page, limit, skip } = parsePagination(q, { defaultLimit: 20 });
  const filter = {};
  if (q.role) filter.role = q.role;
  if (q.status) filter.status = q.status;
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), "i");
    filter.$or = [{ name: rx }, { email: rx }, { college: rx }, { department: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select("name email role status college department createdAt lastActiveAt deletionRequestedAt ratingAverage isEmailVerified avatar").lean(),
    User.countDocuments(filter),
  ]);
  return ok(res, { users, pagination: pageMeta(page, limit, total) });
};

const canManage = (actor, target) => {
  if (String(actor._id) === String(target._id)) return false;
  if (target.role === "superadmin") return false;
  if (target.role === "admin") return actor.role === "superadmin";
  return true;
};

exports.setStatus = async (req, res) => {
  const target = await User.findById(req.params.id).select("+tokenVersion");
  if (!target) throw new AppError("User not found.", 404);
  if (!canManage(req.user, target)) throw new AppError("You can't change this account's status.", 403);
  target.status = req.body.status;
  if (req.body.status === "suspended") target.tokenVersion = (target.tokenVersion || 0) + 1; // force logout
  await target.save();
  log(req.user._id, `user.${req.body.status === "suspended" ? "suspended" : "reactivated"}`, "user", target._id, req.body.note);
  return ok(res, { user: target.toJSON() }, req.body.status === "suspended" ? "Account suspended." : "Account reactivated.");
};

// Super admin only: promote a student to admin or demote an admin.
exports.setRole = async (req, res) => {
  const target = await User.findById(req.params.id).select("+tokenVersion");
  if (!target) throw new AppError("User not found.", 404);
  if (target.role === "superadmin" || String(target._id) === String(req.user._id)) throw new AppError("This account's role can't be changed.", 403);
  target.role = req.body.role;
  target.tokenVersion = (target.tokenVersion || 0) + 1;
  await target.save();
  log(req.user._id, `user.role.${req.body.role}`, "user", target._id);
  return ok(res, { user: target.toJSON() }, `Role changed to ${req.body.role}.`);
};

// Processes an account deletion request: removes the user's personal data.
exports.deleteUser = async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw new AppError("User not found.", 404);
  if (!canManage(req.user, target)) throw new AppError("You can't delete this account.", 403);
  const id = target._id;
  await Promise.all([
    UserSkill.deleteMany({ user: id }),
    Connection.deleteMany({ $or: [{ requester: id }, { recipient: id }] }),
    Resource.deleteMany({ owner: id }),
    LearningSession.updateMany({ $or: [{ mentor: id }, { learner: id }], status: { $in: ["pending", "accepted"] } }, { status: "cancelled", cancelReason: "Account deleted" }),
  ]);
  await target.deleteOne();
  log(req.user._id, "user.deleted", "user", id, target.email);
  return ok(res, {}, "Account deleted.");
};

exports.categories = async (_req, res) => {
  const categories = await SkillCategory.find().sort({ name: 1 }).lean();
  const counts = await Skill.aggregate([{ $group: { _id: "$category", n: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  return ok(res, { categories: categories.map((c) => ({ ...c, skillCount: map.get(String(c._id)) || 0 })) });
};

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

exports.createCategory = async (req, res) => {
  const slug = slugify(req.body.name);
  if (await SkillCategory.exists({ slug })) throw new AppError("A category with this name already exists.", 409);
  const category = await SkillCategory.create({ ...req.body, slug });
  log(req.user._id, "category.created", "category", category._id, category.name);
  return ok(res, { category }, "Category created.", 201);
};

exports.updateCategory = async (req, res) => {
  const slug = slugify(req.body.name);
  if (await SkillCategory.exists({ slug, _id: { $ne: req.params.id } })) throw new AppError("A category with this name already exists.", 409);
  const category = await SkillCategory.findByIdAndUpdate(req.params.id, { ...req.body, slug }, { returnDocument: "after", runValidators: true });
  if (!category) throw new AppError("Category not found.", 404);
  log(req.user._id, "category.updated", "category", category._id, category.name);
  return ok(res, { category }, "Category updated.");
};

exports.deleteCategory = async (req, res) => {
  const inUse = await Skill.exists({ category: req.params.id });
  if (inUse) throw new AppError("This category still has skills. Deactivate it instead.", 409);
  const category = await SkillCategory.findByIdAndDelete(req.params.id);
  if (!category) throw new AppError("Category not found.", 404);
  log(req.user._id, "category.deleted", "category", category._id, category.name);
  return ok(res, {}, "Category deleted.");
};

exports.sessions = async (req, res) => {
  const q = req.validatedQuery;
  const { page, limit, skip } = parsePagination(q, { defaultLimit: 20 });
  const filter = q.status ? { status: q.status } : {};
  const [sessions, total] = await Promise.all([
    LearningSession.find(filter).sort({ scheduledAt: -1 }).skip(skip).limit(limit).populate("mentor learner", "name email").populate("skill", "name").lean(),
    LearningSession.countDocuments(filter),
  ]);
  return ok(res, { sessions, pagination: pageMeta(page, limit, total) });
};

exports.connections = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20 });
  const [connections, total] = await Promise.all([
    Connection.find().sort({ updatedAt: -1 }).skip(skip).limit(limit).populate("requester recipient", "name email").lean(),
    Connection.countDocuments(),
  ]);
  return ok(res, { connections, pagination: pageMeta(page, limit, total) });
};

const TARGET = { user: User, review: Review, resource: Resource, message: Message };

exports.reports = async (req, res) => {
  const q = req.validatedQuery;
  const { page, limit, skip } = parsePagination(q, { defaultLimit: 20 });
  const filter = q.status ? { status: q.status } : {};
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("reporter", "name email").populate("history.by", "name").lean(),
    Report.countDocuments(filter),
  ]);
  // Attach a short preview of the reported item for the moderator.
  const withTargets = await Promise.all(
    reports.map(async (r) => {
      const doc = await TARGET[r.targetType].findById(r.targetId).lean();
      let preview = "Item no longer exists";
      if (doc) {
        if (r.targetType === "user") preview = `${doc.name} (${doc.email})`;
        if (r.targetType === "review") preview = `${doc.rating}/5 — ${doc.comment || "(no comment)"}`;
        if (r.targetType === "resource") preview = doc.title;
        if (r.targetType === "message") preview = doc.text || doc.attachment?.name || "(attachment)";
      }
      return { ...r, target: { exists: Boolean(doc), preview, hidden: Boolean(doc && (doc.isHidden || doc.status === "suspended")) } };
    })
  );
  return ok(res, { reports: withTargets, pagination: pageMeta(page, limit, total) });
};

exports.updateReport = async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new AppError("Report not found.", 404);
  const { status, note, hideContent } = req.body;
  report.status = status;
  report.history.push({ action: status, note, by: req.user._id });

  if (hideContent && status === "resolved") {
    if (report.targetType === "review") {
      const review = await Review.findByIdAndUpdate(report.targetId, { isHidden: true });
      if (review) await Review.recalculate(review.reviewee);
    } else if (report.targetType === "resource") {
      await Resource.findByIdAndUpdate(report.targetId, { isHidden: true });
    } else if (report.targetType === "message") {
      await Message.findByIdAndUpdate(report.targetId, { text: "[removed by moderator]", $unset: { attachment: 1 } });
    } else if (report.targetType === "user") {
      const u = await User.findById(report.targetId).select("+tokenVersion");
      if (u && canManage(req.user, u)) {
        u.status = "suspended";
        u.tokenVersion = (u.tokenVersion || 0) + 1;
        await u.save();
      }
    }
    report.history.push({ action: "content_actioned", note: `${report.targetType} hidden/suspended`, by: req.user._id });
  }
  await report.save();
  log(req.user._id, `report.${status}`, "report", report._id, note);
  await notify({ recipient: report.reporter, sender: req.user._id, type: "report_update", message: `Your report was ${status === "open" ? "reopened" : status}.`, link: "" });
  return ok(res, { report }, "Report updated.");
};

exports.setReviewVisibility = async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, { isHidden: Boolean(req.body.hidden) }, { returnDocument: "after" });
  if (!review) throw new AppError("Review not found.", 404);
  await Review.recalculate(review.reviewee);
  log(req.user._id, review.isHidden ? "review.hidden" : "review.restored", "review", review._id);
  return ok(res, { review }, review.isHidden ? "Review hidden." : "Review restored.");
};

exports.activity = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 25 });
  const [items, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate("actor", "name email role").lean(),
    AuditLog.countDocuments(),
  ]);
  return ok(res, { activity: items, pagination: pageMeta(page, limit, total) });
};
