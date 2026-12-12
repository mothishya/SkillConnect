const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

/* Demo data for presentations. Usage: npm run seed  (add --reset to wipe first)
 * Creates real records in your database — nothing in the app is hard-coded. */
const mongoose = require("mongoose");
const { env, assertRequiredEnv } = require("../config/env");
const M = require("../models");
const { ensureBaseData } = require("../utils/bootstrap");

const PASSWORD = "Demo@1234";
const STUDENTS = [
  ["Aarav Sharma", "CSE", 3, "Builds React apps and loves teaching hooks.", [["React", "Web Development", "advanced", 2], ["JavaScript", "Programming", "advanced", 3]], ["UI/UX Design Basics", "Public Speaking"]],
  ["Diya Menon", "IT", 4, "Product designer who prototypes everything in Figma.", [["Figma", "UI/UX Design", "expert", 3], ["UI/UX Design Basics", "UI/UX Design", "advanced", 3]], ["React", "Python"]],
  ["Karthik Iyer", "ECE", 2, "Python and data science enthusiast.", [["Python", "Programming", "advanced", 3], ["Pandas", "Machine Learning", "intermediate", 1]], ["Cybersecurity Fundamentals", "Figma"]],
  ["Meera Krishnan", "CSE", 4, "CTF player and campus security club lead.", [["Cybersecurity Fundamentals", "Cybersecurity", "advanced", 2], ["Linux", "Programming", "advanced", 3]], ["Machine Learning", "Public Speaking"]],
  ["Rahul Verma", "MBA", 1, "Debate champion, happy to coach presentation skills.", [["Public Speaking", "Communication", "expert", 5], ["Business Strategy", "Business", "intermediate", 1]], ["Python", "SQL"]],
  ["Sneha Reddy", "AI&DS", 3, "Trains models and writes about ML.", [["Machine Learning", "Machine Learning", "advanced", 2], ["SQL", "Database Management", "advanced", 2]], ["React", "Figma"]],
];

async function run() {
  assertRequiredEnv();
  await mongoose.connect(env.MONGO_URI);
  if (process.argv.includes("--reset")) {
    await Promise.all(Object.values(M).map((Model) => Model.deleteMany({})));
    console.log("Database cleared");
  }
  await ensureBaseData();
  const categories = await M.SkillCategory.find().lean();
  const cat = (name) => categories.find((c) => c.name === name) || categories.find((c) => c.name === "Other");

  const skillByName = {};
  const getSkill = async (name, category) => {
    const normalizedName = M.Skill.normalize(name);
    if (!skillByName[normalizedName]) {
      skillByName[normalizedName] =
        (await M.Skill.findOne({ normalizedName })) || (await M.Skill.create({ name, normalizedName, category: cat(category)._id }));
    }
    return skillByName[normalizedName];
  };

  const users = [];
  for (const [i, [name, dept, year, bio, offers, wants]] of STUDENTS.entries()) {
    const email = `${name.split(" ")[0].toLowerCase()}@demo.skillconnect.dev`;
    let user = await M.User.findOne({ email });
    if (!user) {
      user = await M.User.create({
        name, email, password: PASSWORD, department: dept, yearOfStudy: year, bio,
        college: i % 2 ? "Anna University" : "SRM Institute of Science and Technology",
        isEmailVerified: true, availability: "Weekday evenings, Saturday mornings", experienceLevel: "intermediate",
      });
    }
    users.push(user);
    for (const [skill, category, proficiency, years] of offers) {
      const s = await getSkill(skill, category);
      await M.UserSkill.updateOne({ user: user._id, skill: s._id, type: "offer" }, { $setOnInsert: { proficiency, yearsOfExperience: years } }, { upsert: true });
    }
    for (const skill of wants) {
      const s = await getSkill(skill, "Other");
      await M.UserSkill.updateOne({ user: user._id, skill: s._id, type: "want" }, { $setOnInsert: { proficiency: "beginner" } }, { upsert: true });
    }
  }

  // A few connections and a completed, reviewed session so dashboards have real data.
  const [aarav, diya, karthik] = users;
  for (const [a, b] of [[aarav, diya], [karthik, aarav]]) {
    const pairKey = M.Connection.pairKeyFor(a._id, b._id);
    await M.Connection.updateOne({ pairKey }, { $setOnInsert: { requester: a._id, recipient: b._id, status: "accepted", pairKey } }, { upsert: true });
  }
  if (!(await M.LearningSession.exists({ mentor: diya._id, learner: aarav._id }))) {
    const figma = await getSkill("Figma", "UI/UX Design");
    const session = await M.LearningSession.create({
      mentor: diya._id, learner: aarav._id, requestedBy: aarav._id, skill: figma._id,
      scheduledAt: new Date(Date.now() - 3 * 86400000), durationMinutes: 60, timezone: "Asia/Kolkata",
      status: "completed", completedAt: new Date(Date.now() - 3 * 86400000 + 3600000), description: "Auto layout and components",
    });
    await M.Review.create({ session: session._id, reviewer: aarav._id, reviewee: diya._id, rating: 5, comment: "Explained auto layout really clearly." });
    await M.Review.recalculate(diya._id);
  }

  console.log(`Seeded ${users.length} demo students. Log in with e.g. aarav@demo.skillconnect.dev / ${PASSWORD}`);
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
