const SkillCategory = require("../models/SkillCategory");
const User = require("../models/User");
const { env } = require("../config/env");
const logger = require("./logger");

const DEFAULT_CATEGORIES = [
  ["Programming", "Languages, algorithms and problem solving"],
  ["Web Development", "Frontend, backend and full-stack web"],
  ["Database Management", "SQL, NoSQL, data modelling"],
  ["Artificial Intelligence", "AI concepts, LLMs and prompt engineering"],
  ["Machine Learning", "Models, data science and MLOps"],
  ["Cybersecurity", "Security fundamentals, CTFs and ethical hacking"],
  ["UI/UX Design", "Interface design, prototyping and research"],
  ["Communication", "Public speaking, writing and presentation"],
  ["Business", "Entrepreneurship, marketing and finance"],
  ["Creative Arts", "Photography, video, music and illustration"],
  ["Other", "Anything else worth sharing"],
];

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Idempotent: creates default categories and the first super admin if configured.
async function ensureBaseData() {
  if ((await SkillCategory.estimatedDocumentCount()) === 0) {
    await SkillCategory.insertMany(DEFAULT_CATEGORIES.map(([name, description]) => ({ name, description, slug: slugify(name) })));
    logger.info("Seeded default skill categories");
  }
  if (env.SUPERADMIN_EMAIL && env.SUPERADMIN_PASSWORD) {
    const email = env.SUPERADMIN_EMAIL.toLowerCase();
    if (!(await User.exists({ email }))) {
      await User.create({ name: "Super Admin", email, password: env.SUPERADMIN_PASSWORD, role: "superadmin", isEmailVerified: true });
      logger.info(`Created super admin account ${email}`);
    }
  }
}

module.exports = { ensureBaseData, DEFAULT_CATEGORIES, slugify };
