
const express = require("express");

const protect = require("../middleware/authMiddleware");

const {
  addSkill,
  getMySkills,
  updateSkill,
  deleteSkill,
  discoverStudents,
  getStudentProfile,
  getAllStudents
} = require("../controllers/skillController");

const router = express.Router();

// Add a skill (only logged-in users)
router.post("/add", protect, addSkill);
router.get("/my-skills", protect, getMySkills);
router.put("/update", protect, updateSkill);
router.delete("/delete", protect, deleteSkill);
router.get("/discover", protect, discoverStudents);
router.get("/profile/:id", protect, getStudentProfile);
router.get("/all", protect, getAllStudents);

module.exports = router;
