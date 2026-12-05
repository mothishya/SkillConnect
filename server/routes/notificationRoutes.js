
const express = require("express");

const protect = require("../middleware/authMiddleware");

const {
  getNotifications,
  markAsRead,
} = require("../controllers/notificationController");

const router = express.Router();

// Get all notifications
router.get("/", protect, getNotifications);

// Mark notification as read
router.patch("/:id/read", protect, markAsRead);

module.exports = router;
