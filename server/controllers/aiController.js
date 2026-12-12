const User = require("../models/User");
const UserSkill = require("../models/UserSkill");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { env } = require("../config/env");
const { generate, parseJson, isAIConfigured } = require("../services/aiService");
const { findMatches } = require("../services/matchingService");
const { isOnline } = require("../sockets");
const logger = require("../utils/logger");

const today = () => new Date().toISOString().slice(0, 10);

// Per-user daily quota stored in MongoDB.
async function consumeQuota(userId) {
  const day = today();
  const user = await User.findOneAndUpdate(
    { _id: userId, $or: [{ "aiUsage.day": { $ne: day } }, { "aiUsage.count": { $lt: env.AI_DAILY_LIMIT } }] },
    [{ $set: { aiUsage: { day, count: { $cond: [{ $eq: ["$aiUsage.day", day] }, { $add: ["$aiUsage.count", 1] }, 1] } } } }],
    { returnDocument: "after", updatePipeline: true }
  ).select("+aiUsage");
  if (!user) throw new AppError(`You've reached today's limit of ${env.AI_DAILY_LIMIT} AI requests. Try again tomorrow.`, 429);
  return env.AI_DAILY_LIMIT - user.aiUsage.count;
}

exports.status = async (req, res) => {
  const user = await User.findById(req.user._id).select("+aiUsage").lean();
  const used = user.aiUsage && user.aiUsage.day === today() ? user.aiUsage.count : 0;
  return ok(res, { available: isAIConfigured(), model: isAIConfigured() ? env.GEMINI_MODEL : null, dailyLimit: env.AI_DAILY_LIMIT, remaining: Math.max(0, env.AI_DAILY_LIMIT - used) });
};

// Recommendations come from the database engine; Gemini (when available) only
// re-ranks those real candidates and writes the explanation. It cannot add people.
exports.matches = async (req, res) => {
  const matches = await findMatches(req.user._id, { limit: 10 });
  const withPresence = (list) => list.map((m) => ({ ...m, user: { ...m.user, online: isOnline(m.user._id) } }));
  if (!matches.length || !isAIConfigured()) {
    return ok(res, { matches: withPresence(matches), source: "database", aiAvailable: isAIConfigured() });
  }
  try {
    await consumeQuota(req.user._id);
    const mine = await UserSkill.find({ user: req.user._id }).populate("skill", "name").lean();
    const me = await User.findById(req.user._id).lean();
    const profile = {
      wantsToLearn: mine.filter((s) => s.type === "want").map((s) => s.skill.name),
      canTeach: mine.filter((s) => s.type === "offer").map((s) => `${s.skill.name} (${s.proficiency})`),
      learningPreferences: me.learningPreferences || "not specified",
      department: me.department,
    };
    const candidates = matches.map((m) => ({
      id: String(m.user._id),
      department: m.user.department,
      teaches: m.teaches,
      wantsToLearn: m.learns.map((l) => l.name),
      rating: m.user.ratingAverage,
      reviews: m.user.ratingCount,
    }));
    const text = await generate({
      system:
        "You rank peer-learning partners for a university skill-exchange platform. Only use the candidate ids you are given. Never invent people or skills. Reply with JSON only.",
      prompt: `Student profile: ${JSON.stringify(profile)}\nCandidates: ${JSON.stringify(candidates)}\nReturn {"ranking":[{"id":"<candidate id>","reason":"<one or two sentences, specific, max 40 words>"}]} ordered best first. Include every candidate once.`,
      json: true,
      maxOutputTokens: 1200,
    });
    const parsed = parseJson(text);
    const byId = new Map(matches.map((m) => [String(m.user._id), m]));
    const ranked = [];
    for (const r of parsed.ranking || []) {
      const m = byId.get(String(r.id));
      if (m && !ranked.includes(m)) ranked.push({ ...m, aiReason: String(r.reason || "").slice(0, 300) });
    }
    matches.forEach((m) => {
      if (!ranked.find((r) => r.user._id === m.user._id)) ranked.push(m);
    });
    return ok(res, { matches: withPresence(ranked), source: "ai", aiAvailable: true });
  } catch (error) {
    if (error.statusCode === 429) throw error;
    logger.warn(`AI matching fell back to database ranking: ${error.message}`);
    return ok(res, { matches: withPresence(matches), source: "database", aiAvailable: true, notice: "AI ranking is unavailable right now, so these are ranked by skill overlap." });
  }
};

const MODES = {
  roadmap: "Create a step-by-step learning roadmap with phases, estimated weeks, key topics and a mini project per phase.",
  explain: "Explain the concept clearly for a university student, with a simple analogy, a short example and common mistakes.",
  questions: "Write 8 practice questions of increasing difficulty with concise answers at the end.",
  projects: "Suggest 5 portfolio project ideas with difficulty, core features and the skills each one practises.",
  resources: "Suggest learning resources by type (official docs, free courses, books, practice sites). Name well-known, real resources only and say when the student should verify availability.",
  improve: "Review the learning plan, point out gaps and unrealistic timelines, and propose an improved plan.",
  guidance: "Give personalised, practical learning guidance and next steps.",
};

exports.assistant = async (req, res) => {
  if (!isAIConfigured()) {
    throw new AppError("The AI assistant isn't configured on this server yet. Ask the admin to add a Gemini API key.", 503);
  }
  const remaining = await consumeQuota(req.user._id);
  const mine = await UserSkill.find({ user: req.user._id }).populate("skill", "name").lean();
  const context = `Student context — can teach: ${mine.filter((s) => s.type === "offer").map((s) => s.skill.name).join(", ") || "none listed"}; wants to learn: ${mine.filter((s) => s.type === "want").map((s) => s.skill.name).join(", ") || "none listed"}.`;
  const answer = await generate({
    system: `You are SkillConnect's learning assistant for university students. ${MODES[req.body.mode]} Use Markdown headings and lists. Stay on educational topics; politely decline anything unrelated to learning. Keep answers under 600 words.`,
    prompt: `${context}\n\nRequest: ${req.body.prompt}`,
    maxOutputTokens: 1800,
  });
  return ok(res, { answer, remaining });
};
