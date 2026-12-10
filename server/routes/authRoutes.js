const express = require("express");

const {
  registerUser,
  bulkRegisterStudents,
  loginUser,
  getProfile,
  updateProfile,
  logoutUser,
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Public routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/bulk-register", bulkRegisterStudents);
router.put("/profile", protect, updateProfile);
router.get("/profile", protect, getProfile);
router.post("/logout", protect, logoutUser);


module.exports = router;