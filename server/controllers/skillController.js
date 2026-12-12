const Skill = require("../models/Skill");
const SkillCategory = require("../models/SkillCategory");
const UserSkill = require("../models/UserSkill");
const AppError = require("../utils/AppError");
const { ok, escapeRegex } = require("../utils/response");

const populateSkill = { path: "skill", populate: { path: "category", select: "name slug" } };

exports.listCategories = async (_req, res) => {
  const categories = await SkillCategory.find({ isActive: true }).sort({ name: 1 }).lean();
  return ok(res, { categories });
};

// Catalogue search used for autocomplete and the discovery filters.
exports.searchCatalog = async (req, res) => {
  const { q, category } = req.validatedQuery;
  const filter = {};
  if (q) filter.name = new RegExp(escapeRegex(q), "i");
  if (category) filter.category = category;
  const skills = await Skill.find(filter).populate("category", "name").sort({ name: 1 }).limit(20).lean();
  return ok(res, { skills });
};

exports.mySkills = async (req, res) => {
  const skills = await UserSkill.find({ user: req.user._id }).populate(populateSkill).sort({ createdAt: -1 }).lean();
  return ok(res, { skills });
};

exports.addSkill = async (req, res) => {
  const { name, categoryId, type, proficiency, yearsOfExperience, description } = req.body;
  const category = await SkillCategory.findOne({ _id: categoryId, isActive: true });
  if (!category) throw new AppError("Choose a valid skill category.", 400);

  const normalizedName = Skill.normalize(name);
  // Reuse the canonical skill if it exists so "react" and "React" are the same skill.
  let skill = await Skill.findOne({ normalizedName });
  if (!skill) {
    try {
      skill = await Skill.create({ name: name.trim(), normalizedName, category: category._id });
    } catch (e) {
      if (e.code !== 11000) throw e;
      skill = await Skill.findOne({ normalizedName });
    }
  }
  if (await UserSkill.exists({ user: req.user._id, skill: skill._id, type })) {
    throw new AppError(`${skill.name} is already in your ${type === "offer" ? "teaching" : "learning"} list.`, 409);
  }
  const count = await UserSkill.countDocuments({ user: req.user._id, type });
  if (count >= 30) throw new AppError("You can list up to 30 skills of each type.", 400);

  const userSkill = await UserSkill.create({
    user: req.user._id,
    skill: skill._id,
    type,
    proficiency: type === "want" ? "beginner" : proficiency,
    yearsOfExperience: type === "want" ? 0 : yearsOfExperience,
    description,
  });
  await userSkill.populate(populateSkill);
  return ok(res, { skill: userSkill }, `${skill.name} added.`, 201);
};

exports.updateSkill = async (req, res) => {
  const userSkill = await UserSkill.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, req.body, {
    returnDocument: "after",
    runValidators: true,
  }).populate(populateSkill);
  if (!userSkill) throw new AppError("Skill not found.", 404);
  return ok(res, { skill: userSkill }, "Skill updated.");
};

exports.deleteSkill = async (req, res) => {
  const deleted = await UserSkill.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) throw new AppError("Skill not found.", 404);
  return ok(res, {}, "Skill removed.");
};
