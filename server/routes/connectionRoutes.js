
const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
  sendRequest,
  getIncomingRequests,
  updateRequestStatus,
  getMyConnections,
} = require("../controllers/connectionController");

const router = express.Router();

// Send connection request
router.post("/send", protect, sendRequest);

// View incoming requests
router.get("/incoming", protect, getIncomingRequests);

// Accept or reject a request
router.patch("/:id/status", protect, updateRequestStatus);

// View accepted connections
router.get("/my-connections", protect, getMyConnections);

module.exports = router;
