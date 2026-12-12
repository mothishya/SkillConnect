const LearningSession = require("../models/LearningSession");
const UserSkill = require("../models/UserSkill");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { ok, parsePagination, pageMeta } = require("../utils/response");
const { notify } = require("../services/notificationService");

const PERSON = "name avatar department college";
const MIN_LEAD_MS = 30 * 60 * 1000; // must be booked at least 30 minutes ahead
const MAX_AHEAD_MS = 180 * 24 * 60 * 60 * 1000; // and at most ~6 months ahead

const when = (d, tz) => {
  try {
    return new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: tz || "UTC" });
  } catch {
    return new Date(d).toISOString();
  }
};

function validateTime(date) {
  const t = date.getTime();
  if (Number.isNaN(t)) throw new AppError("Choose a valid date and time.", 400);
  if (t < Date.now() + MIN_LEAD_MS) throw new AppError("Sessions must be scheduled at least 30 minutes in advance.", 400);
  if (t > Date.now() + MAX_AHEAD_MS) throw new AppError("Sessions can be scheduled up to 6 months ahead.", 400);
}

// Rejects a booking that overlaps another pending/accepted session of either participant.
async function assertNoClash(userIds, start, durationMinutes, excludeId) {
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const candidates = await LearningSession.find({
    _id: { $ne: excludeId },
    status: { $in: ["pending", "accepted"] },
    $or: [{ mentor: { $in: userIds } }, { learner: { $in: userIds } }],
    scheduledAt: { $lt: end, $gte: new Date(start.getTime() - 240 * 60000) },
  }).lean();
  const clash = candidates.find((s) => new Date(s.scheduledAt).getTime() + s.durationMinutes * 60000 > start.getTime());
  if (clash) throw new AppError("This time overlaps another session for you or your partner. Pick a different slot.", 409);
}

async function loadForParticipant(id, userId) {
  const session = await LearningSession.findOne({ _id: id, $or: [{ mentor: userId }, { learner: userId }] });
  if (!session) throw new AppError("Session not found.", 404);
  return session;
}

const other = (s, me) => (String(s.mentor) === String(me) ? s.learner : s.mentor);
const populate = (q) => q.populate("mentor learner", PERSON).populate("skill", "name");

exports.create = async (req, res) => {
  const { mentorId, skillId, scheduledAt, durationMinutes, description, timezone, meetingLink } = req.body;
  if (mentorId === String(req.user._id)) throw new AppError("You can't book a session with yourself.", 400);
  const mentor = await User.findOne({ _id: mentorId, status: "active" });
  if (!mentor) throw new AppError("Mentor not found.", 404);
  if (!(await UserSkill.exists({ user: mentorId, skill: skillId, type: "offer" }))) {
    throw new AppError(`${mentor.name} doesn't offer this skill.`, 400);
  }
  const start = new Date(scheduledAt);
  validateTime(start);
  await assertNoClash([req.user._id, mentor._id], start, durationMinutes);

  const session = await LearningSession.create({
    mentor: mentorId,
    learner: req.user._id,
    requestedBy: req.user._id,
    skill: skillId,
    scheduledAt: start,
    durationMinutes,
    description,
    timezone,
    meetingLink: meetingLink || "",
  });
  await notify({
    recipient: mentorId,
    sender: req.user._id,
    type: "session_request",
    message: `${req.user.name} requested a learning session on ${when(start, timezone)}.`,
    link: "/sessions?scope=pending",
  });
  const full = await populate(LearningSession.findById(session._id));
  return ok(res, { session: full }, "Session requested.", 201);
};

exports.list = async (req, res) => {
  const { scope } = req.validatedQuery;
  const { page, limit, skip } = parsePagination(req.validatedQuery, { defaultLimit: 20 });
  const me = req.user._id;
  const now = new Date();
  const base = { $or: [{ mentor: me }, { learner: me }] };
  const filters = {
    upcoming: { ...base, status: "accepted", scheduledAt: { $gte: new Date(now.getTime() - 4 * 3600000) } },
    pending: { ...base, status: "pending" },
    past: { ...base, $and: [{ $or: [{ status: { $in: ["completed", "cancelled", "rejected"] } }, { status: "accepted", scheduledAt: { $lt: now } }] }] },
    all: base,
  };
  const filter = filters[scope];
  const sort = scope === "past" ? { scheduledAt: -1 } : { scheduledAt: 1 };
  const [sessions, total] = await Promise.all([
    populate(LearningSession.find(filter).sort(sort).skip(skip).limit(limit)),
    LearningSession.countDocuments(filter),
  ]);
  return ok(res, { sessions, pagination: pageMeta(page, limit, total) });
};

exports.accept = async (req, res) => {
  const session = await LearningSession.findOne({ _id: req.params.id, mentor: req.user._id, status: "pending" });
  if (!session) throw new AppError("Session request not found or already handled.", 404);
  if (session.scheduledAt < new Date()) throw new AppError("This request's time has already passed. Ask for a reschedule.", 400);
  await assertNoClash([session.mentor, session.learner], session.scheduledAt, session.durationMinutes, session._id);
  session.status = "accepted";
  if (req.body.meetingLink) session.meetingLink = req.body.meetingLink;
  await session.save();
  await notify({ recipient: session.learner, sender: req.user._id, type: "session_accepted", message: `${req.user.name} accepted your session for ${when(session.scheduledAt, session.timezone)}.`, link: "/sessions" });
  return ok(res, { session: await populate(LearningSession.findById(session._id)) }, "Session accepted.");
};

exports.reject = async (req, res) => {
  const session = await LearningSession.findOne({ _id: req.params.id, mentor: req.user._id, status: "pending" });
  if (!session) throw new AppError("Session request not found or already handled.", 404);
  session.status = "rejected";
  await session.save();
  await notify({ recipient: session.learner, sender: req.user._id, type: "session_rejected", message: `${req.user.name} couldn't take your session request.`, link: "/sessions?scope=past" });
  return ok(res, { session }, "Session declined.");
};

exports.cancel = async (req, res) => {
  const session = await loadForParticipant(req.params.id, req.user._id);
  if (!["pending", "accepted"].includes(session.status)) throw new AppError("Only pending or upcoming sessions can be cancelled.", 400);
  session.status = "cancelled";
  session.cancelledBy = req.user._id;
  session.cancelReason = req.body.reason;
  await session.save();
  await notify({ recipient: other(session, req.user._id), sender: req.user._id, type: "session_cancelled", message: `${req.user.name} cancelled the session on ${when(session.scheduledAt, session.timezone)}.`, link: "/sessions?scope=past" });
  return ok(res, { session }, "Session cancelled.");
};

exports.reschedule = async (req, res) => {
  const session = await loadForParticipant(req.params.id, req.user._id);
  if (!["pending", "accepted"].includes(session.status)) throw new AppError("Only pending or upcoming sessions can be rescheduled.", 400);
  const start = new Date(req.body.scheduledAt);
  const duration = req.body.durationMinutes || session.durationMinutes;
  validateTime(start);
  await assertNoClash([session.mentor, session.learner], start, duration, session._id);
  session.rescheduleHistory.push({ from: session.scheduledAt, to: start, by: req.user._id, at: new Date() });
  session.scheduledAt = start;
  session.durationMinutes = duration;
  session.reminderSent = false;
  // A reschedule must be re-confirmed by the mentor unless the mentor made it.
  if (String(session.mentor) !== String(req.user._id)) session.status = "pending";
  await session.save();
  await notify({ recipient: other(session, req.user._id), sender: req.user._id, type: "session_rescheduled", message: `${req.user.name} moved your session to ${when(start, session.timezone)}.`, link: "/sessions" });
  return ok(res, { session: await populate(LearningSession.findById(session._id)) }, "Session rescheduled.");
};

exports.complete = async (req, res) => {
  const session = await loadForParticipant(req.params.id, req.user._id);
  if (session.status !== "accepted") throw new AppError("Only accepted sessions can be marked complete.", 400);
  if (session.scheduledAt > new Date()) throw new AppError("You can mark a session complete once it has started.", 400);
  session.status = "completed";
  session.completedAt = new Date();
  await session.save();
  await notify({ recipient: other(session, req.user._id), sender: req.user._id, type: "session_completed", message: `Your session with ${req.user.name} is complete — leave a review.`, link: "/sessions?scope=past" });
  return ok(res, { session }, "Session marked complete.");
};

// Background job: notifies both participants ~1 hour before an accepted session.
exports.sendDueReminders = async () => {
  const now = Date.now();
  const due = await LearningSession.find({
    status: "accepted",
    reminderSent: false,
    scheduledAt: { $gte: new Date(now), $lte: new Date(now + 60 * 60000) },
  })
    .populate("skill", "name")
    .populate("mentor learner", "name")
    .limit(200);
  for (const s of due) {
    s.reminderSent = true;
    await s.save();
    for (const [me, them] of [[s.mentor, s.learner], [s.learner, s.mentor]]) {
      await notify({
        recipient: me._id,
        sender: them._id,
        type: "session_reminder",
        message: `Reminder: your ${s.skill ? s.skill.name : "learning"} session with ${them.name} starts at ${when(s.scheduledAt, s.timezone)}.`,
        link: "/sessions",
      });
    }
  }
  return due.length;
};
