const mongoose = require("mongoose");
const User = require("../models/User");
const UserSkill = require("../models/UserSkill");
const Skill = require("../models/Skill");
const Connection = require("../models/Connection");
const LearningSession = require("../models/LearningSession");
const Notification = require("../models/Notification");
const Review = require("../models/Review");
const AppError = require("../utils/AppError");
const { ok, parsePagination, pageMeta, escapeRegex } = require("../utils/response");
const { uploadBuffer, deleteAsset } = require("../services/uploadService");
const { findMatches } = require("../services/matchingService");
const { isOnline } = require("../sockets");

const PUBLIC_FIELDS =
  "name avatar college department yearOfStudy bio experienceLevel learningPreferences achievements certificates links availability ratingAverage ratingCount createdAt role settings.profileVisibility";

const LEVEL_ORDER = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };

async function areConnected(a, b) {
  return Boolean(await Connection.exists({ pairKey: Connection.pairKeyFor(a, b), status: "accepted" }));
}

exports.getMe = async (req, res) => {
  const skills = await UserSkill.find({ user: req.user._id }).populate({ path: "skill", populate: { path: "category", select: "name slug" } }).lean();
  return ok(res, { user: req.user.toJSON(), skills });
};

exports.updateMe = async (req, res) => {
  const updates = { ...req.body };
  if (updates.links) {
    for (const [k, v] of Object.entries(updates.links)) updates[`links.${k}`] = v ?? "";
    delete updates.links;
  }
  if (updates.yearOfStudy === null) {
    delete updates.yearOfStudy;
    updates.$unset = { yearOfStudy: 1 };
  }
  const user = await User.findByIdAndUpdate(req.user._id, updates, { returnDocument: "after", runValidators: true });
  return ok(res, { user: user.toJSON() }, "Profile saved.");
};

exports.updateSettings = async (req, res) => {
  const set = {};
  const flatten = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === "object") flatten(v, `${prefix}${k}.`);
      else set[`${prefix}${k}`] = v;
    }
  };
  flatten(req.body, "settings.");
  const user = await User.findByIdAndUpdate(req.user._id, { $set: set }, { returnDocument: "after", runValidators: true });
  return ok(res, { user: user.toJSON() }, "Settings saved.");
};

exports.uploadAvatar = async (req, res) => {
  if (!req.file) throw new AppError("Choose an image to upload.", 400);
  const uploaded = await uploadBuffer(req.file, "avatars");
  const previous = req.user.avatar && req.user.avatar.publicId;
  req.user.avatar = { url: uploaded.url, publicId: uploaded.publicId };
  await req.user.save();
  if (previous) deleteAsset(previous, "image");
  return ok(res, { user: req.user.toJSON() }, "Profile picture updated.");
};

exports.removeAvatar = async (req, res) => {
  const previous = req.user.avatar && req.user.avatar.publicId;
  req.user.avatar = {};
  await req.user.save();
  if (previous) deleteAsset(previous, "image");
  return ok(res, { user: req.user.toJSON() }, "Profile picture removed.");
};

exports.addCertificate = async (req, res) => {
  if (!req.file) throw new AppError("Choose a certificate file (PDF or image).", 400);
  if (req.user.certificates.length >= 15) throw new AppError("You can upload up to 15 certificates.", 400);
  const uploaded = await uploadBuffer(req.file, "certificates");
  req.user.certificates.push({ title: req.body.title, issuer: req.body.issuer, url: uploaded.url, publicId: uploaded.publicId });
  await req.user.save();
  return ok(res, { user: req.user.toJSON() }, "Certificate added.", 201);
};

exports.removeCertificate = async (req, res) => {
  const cert = req.user.certificates.id(req.params.id);
  if (!cert) throw new AppError("Certificate not found.", 404);
  const publicId = cert.publicId;
  const isImage = /\.(png|jpe?g|webp|gif)$/i.test(cert.url);
  cert.deleteOne();
  await req.user.save();
  deleteAsset(publicId, isImage ? "image" : "raw");
  return ok(res, { user: req.user.toJSON() }, "Certificate removed.");
};

exports.requestDeletion = async (req, res) => {
  req.user.deletionRequestedAt = new Date();
  await req.user.save();
  return ok(res, { user: req.user.toJSON() }, "Deletion request sent. An admin will process it.");
};

exports.cancelDeletion = async (req, res) => {
  req.user.deletionRequestedAt = undefined;
  await req.user.save();
  return ok(res, { user: req.user.toJSON() }, "Deletion request withdrawn.");
};

exports.dashboard = async (req, res) => {
  const uid = req.user._id;
  const now = new Date();
  const [skillCounts, connections, pendingIncoming, upcoming, completed, notifications, sessionsByMonth, recentReviews] =
    await Promise.all([
      UserSkill.aggregate([{ $match: { user: uid } }, { $group: { _id: "$type", n: { $sum: 1 } } }]),
      Connection.countDocuments({ $or: [{ requester: uid }, { recipient: uid }], status: "accepted" }),
      Connection.countDocuments({ recipient: uid, status: "pending" }),
      LearningSession.find({ $or: [{ mentor: uid }, { learner: uid }], status: "accepted", scheduledAt: { $gte: now } })
        .sort({ scheduledAt: 1 })
        .limit(5)
        .populate("mentor learner", "name avatar")
        .populate("skill", "name")
        .lean({ virtuals: true }),
      LearningSession.aggregate([
        { $match: { $or: [{ mentor: uid }, { learner: uid }], status: "completed" } },
        { $group: { _id: { $cond: [{ $eq: ["$mentor", uid] }, "taught", "learned"] }, n: { $sum: 1 } } },
      ]),
      Notification.find({ recipient: uid }).sort({ createdAt: -1 }).limit(5).populate("sender", "name avatar").lean(),
      LearningSession.aggregate([
        {
          $match: {
            $or: [{ mentor: uid }, { learner: uid }],
            status: "completed",
            scheduledAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) },
          },
        },
        { $group: { _id: { y: { $year: "$scheduledAt" }, m: { $month: "$scheduledAt" } }, n: { $sum: 1 } } },
      ]),
      Review.find({ reviewee: uid, isHidden: false }).sort({ createdAt: -1 }).limit(3).populate("reviewer", "name avatar").lean(),
    ]);

  const pendingSessions = await LearningSession.countDocuments({ mentor: uid, status: "pending" });
  const count = (arr, key) => (arr.find((x) => x._id === key) || {}).n || 0;

  // Last 6 months of completed sessions, zero-filled, for the progress chart.
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const hit = sessionsByMonth.find((x) => x._id.y === d.getFullYear() && x._id.m === d.getMonth() + 1);
    months.push({ month: d.toLocaleString("en", { month: "short" }), sessions: hit ? hit.n : 0 });
  }

  return ok(res, {
    stats: {
      skillsOffered: count(skillCounts, "offer"),
      skillsWanted: count(skillCounts, "want"),
      connections,
      pendingRequests: pendingIncoming + pendingSessions,
      pendingConnectionRequests: pendingIncoming,
      pendingSessionRequests: pendingSessions,
      upcomingSessions: upcoming.length,
      completedSessions: count(completed, "taught") + count(completed, "learned"),
      sessionsTaught: count(completed, "taught"),
      sessionsLearned: count(completed, "learned"),
      averageRating: req.user.ratingAverage,
      ratingCount: req.user.ratingCount,
      profileCompletion: req.user.profileCompletion,
    },
    upcoming,
    notifications,
    progress: months,
    recentReviews,
  });
};

exports.discover = async (req, res) => {
  const q = req.validatedQuery;
  const { page, limit, skip } = parsePagination(q);
  const filter = {
    _id: { $ne: req.user._id },
    role: "student",
    status: "active",
    "settings.profileVisibility": { $ne: "private" },
  };
  if (q.department) filter.department = new RegExp(escapeRegex(q.department), "i");
  if (q.college) filter.college = new RegExp(escapeRegex(q.college), "i");

  // Skill / category / proficiency filters resolve through UserSkill (offered skills).

  if (q.skill || q.category || q.proficiency) {
    const skillFilter = {};
    if (q.skill) skillFilter.name = new RegExp(escapeRegex(q.skill), "i");
    if (q.category) skillFilter.category = q.category;
    const skillIds = Object.keys(skillFilter).length ? await Skill.find(skillFilter).distinct("_id") : null;
    const usFilter = { type: "offer" };
    if (skillIds) usFilter.skill = { $in: skillIds };
    if (q.proficiency) usFilter.proficiency = { $in: Object.keys(LEVEL_ORDER).filter((l) => LEVEL_ORDER[l] >= LEVEL_ORDER[q.proficiency]) };
    const skillMatch = await UserSkill.find(usFilter).select("user yearsOfExperience").lean();
    filter._id = { $in: [...new Set(skillMatch.map((s) => String(s.user)))].filter((id) => id !== String(req.user._id)).map((id) => new mongoose.Types.ObjectId(id)) };
  }
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), "i");
    const bySkill = await Skill.find({ name: rx }).distinct("_id");
    const skillUsers = bySkill.length ? await UserSkill.find({ skill: { $in: bySkill }, type: "offer" }).distinct("user") : [];
    filter.$or = [{ name: rx }, { department: rx }, { college: rx }, { _id: { $in: skillUsers } }];
  }

  const sortMap = { rating: { ratingAverage: -1, ratingCount: -1 }, newest: { createdAt: -1 }, name: { name: 1 } };
  let users;
  const total = await User.countDocuments(filter);
  if (q.sort === "experience") {
    // Sort by the student's highest years of experience among offered skills.
    const all = await User.find(filter).select("_id").lean();
    const exp = await UserSkill.aggregate([
      { $match: { user: { $in: all.map((u) => u._id) }, type: "offer" } },
      { $group: { _id: "$user", maxYears: { $max: "$yearsOfExperience" } } },
    ]);
    const expMap = new Map(exp.map((e) => [String(e._id), e.maxYears]));
    const ordered = all.map((u) => String(u._id)).sort((a, b) => (expMap.get(b) || 0) - (expMap.get(a) || 0)).slice(skip, skip + limit);
    const docs = await User.find({ _id: { $in: ordered } }).select(PUBLIC_FIELDS).lean({ virtuals: true });
    users = ordered.map((id) => docs.find((d) => String(d._id) === id)).filter(Boolean);
  } else {
    users = await User.find(filter).select(PUBLIC_FIELDS).sort(sortMap[q.sort] || sortMap.rating).skip(skip).limit(limit).lean();
  }

  const ids = users.map((u) => u._id);
  const [skills, conns] = await Promise.all([
    UserSkill.find({ user: { $in: ids } }).populate("skill", "name").lean(),
    Connection.find({ pairKey: { $in: ids.map((id) => Connection.pairKeyFor(id, req.user._id)) } }).lean(),
  ]);
  const results = users.map((u) => {
    const conn = conns.find((c) => c.pairKey === Connection.pairKeyFor(u._id, req.user._id));
    return {
      ...u,
      online: isOnline(u._id),
      skillsOffered: skills.filter((s) => String(s.user) === String(u._id) && s.type === "offer").map((s) => ({ name: s.skill.name, proficiency: s.proficiency, years: s.yearsOfExperience })),
      skillsWanted: skills.filter((s) => String(s.user) === String(u._id) && s.type === "want").map((s) => s.skill.name),
      connection: conn ? { id: conn._id, status: conn.status, outgoing: String(conn.requester) === String(req.user._id) } : null,
    };
  });
  return ok(res, { users: results, pagination: pageMeta(page, limit, total) });
};

exports.getProfile = async (req, res) => {
  const target = await User.findById(req.params.id).select(`${PUBLIC_FIELDS.replace(" settings.profileVisibility", "")} email registrationNumber status settings`);
  if (!target || target.status !== "active") throw new AppError("Student not found.", 404);
  const isSelf = String(target._id) === String(req.user._id);
  const isAdmin = ["admin", "superadmin"].includes(req.user.role);
  const connection = await Connection.findOne({ pairKey: Connection.pairKeyFor(target._id, req.user._id) }).lean();
  const connected = connection && connection.status === "accepted";
  const visibility = target.settings.profileVisibility;

  const json = target.toJSON();
  if (!isSelf && !isAdmin) {
    if (visibility === "private" || (visibility === "connections" && !connected)) {
      return ok(res, {
        restricted: true,
        user: { _id: json._id, name: json.name, avatar: json.avatar, college: json.college, department: json.department },
        connection: connection ? { id: connection._id, status: connection.status, outgoing: String(connection.requester) === String(req.user._id) } : null,
      });
    }
    if (!target.settings.showEmail) delete json.email;
    if (!target.settings.showRegistrationNumber) delete json.registrationNumber;
    delete json.settings;
  }
  const [skills, reviews] = await Promise.all([
    UserSkill.find({ user: target._id }).populate({ path: "skill", populate: { path: "category", select: "name" } }).lean(),
    Review.find({ reviewee: target._id, isHidden: false }).sort({ createdAt: -1 }).limit(10).populate("reviewer", "name avatar").populate({ path: "session", select: "skill", populate: { path: "skill", select: "name" } }).lean(),
  ]);
  return ok(res, {
    user: { ...json, online: isOnline(target._id) },
    skills,
    reviews,
    connection: connection ? { id: connection._id, status: connection.status, outgoing: String(connection.requester) === String(req.user._id) } : null,
  });
};

exports.recommendations = async (req, res) => {
  const matches = await findMatches(req.user._id, { limit: 8 });
  return ok(res, { matches: matches.map((m) => ({ ...m, user: { ...m.user, online: isOnline(m.user._id) } })), source: "database" });
};

exports.areConnected = areConnected;
