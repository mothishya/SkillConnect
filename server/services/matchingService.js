const mongoose = require("mongoose");
const User = require("../models/User");
const UserSkill = require("../models/UserSkill");
const Connection = require("../models/Connection");

const LEVEL = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };

/**
 * Database-only recommendation engine (always available; used as the AI fallback).
 * Scores real students who offer what the user wants to learn, boosting mutual
 * exchanges, proficiency, experience, rating and shared college/department.
 */
async function findMatches(userId, { limit = 10 } = {}) {
  const me = await User.findById(userId).lean();
  if (!me) return [];
  const mine = await UserSkill.find({ user: userId }).populate("skill", "name").lean();
  const wantIds = mine.filter((s) => s.type === "want").map((s) => s.skill._id);
  const offerIds = mine.filter((s) => s.type === "offer").map((s) => s.skill._id);
  if (!wantIds.length && !offerIds.length) return [];

  // Exclude people the user is already connected with or has a pending request to.
  const existing = await Connection.find({
    $or: [{ requester: userId }, { recipient: userId }],
    status: { $in: ["pending", "accepted"] },
  }).lean();
  const excluded = new Set([String(userId)]);
  existing.forEach((c) => {
    excluded.add(String(c.requester));
    excluded.add(String(c.recipient));
  });

  const [teaching, learning] = await Promise.all([
    wantIds.length ? UserSkill.find({ skill: { $in: wantIds }, type: "offer" }).populate("skill", "name").lean() : [],
    offerIds.length ? UserSkill.find({ skill: { $in: offerIds }, type: "want" }).populate("skill", "name").lean() : [],
  ]);

  const candidates = new Map();
  const entry = (uid) => {
    if (!candidates.has(uid)) candidates.set(uid, { score: 0, teaches: [], learns: [] });
    return candidates.get(uid);
  };
  teaching.forEach((s) => {
    const uid = String(s.user);
    if (excluded.has(uid)) return;
    const e = entry(uid);
    e.score += 10 + LEVEL[s.proficiency] * 2 + Math.min(s.yearsOfExperience || 0, 5);
    e.teaches.push({ name: s.skill.name, proficiency: s.proficiency, years: s.yearsOfExperience || 0 });
  });
  learning.forEach((s) => {
    const uid = String(s.user);
    if (excluded.has(uid)) return;
    const e = entry(uid);
    e.score += 5;
    e.learns.push({ name: s.skill.name });
  });
  if (!candidates.size) return [];

  const users = await User.find({
    _id: { $in: [...candidates.keys()].map((id) => new mongoose.Types.ObjectId(id)) },
    status: "active",
    role: "student",
    "settings.profileVisibility": { $ne: "private" },
  })
    .select("name avatar college department yearOfStudy bio ratingAverage ratingCount experienceLevel")
    .lean();

  return users
    .map((u) => {
      const e = candidates.get(String(u._id));
      let score = e.score + (u.ratingAverage || 0) * 2;
      const reasons = [];
      if (e.teaches.length) {
        reasons.push(
          `Can teach ${e.teaches.map((t) => `${t.name} (${t.proficiency})`).join(", ")}`
        );
      }
      if (e.learns.length) reasons.push(`Wants to learn ${e.learns.map((t) => t.name).join(", ")} — which you offer`);
      if (e.teaches.length && e.learns.length) {
        score += 8;
        reasons.push("Mutual skill exchange");
      }
      if (me.college && u.college && me.college.toLowerCase() === u.college.toLowerCase()) {
        score += 3;
        reasons.push("Same college");
      }
      if (me.department && u.department && me.department.toLowerCase() === u.department.toLowerCase()) {
        score += 2;
        reasons.push("Same department");
      }
      if (u.ratingCount) reasons.push(`Rated ${u.ratingAverage}/5 by ${u.ratingCount} learner(s)`);
      return { user: u, score: Math.round(score), teaches: e.teaches, learns: e.learns, reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

module.exports = { findMatches };
