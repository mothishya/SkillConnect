
const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
  sendRequest,
  getIncomingRequests,
  updateRequestStatus,
  getMyConnections,
} = require("../controllers/connectionController");

const router = express.Router();

router.post("/send", protect, sendRequest);
router.get("/incoming", protect, getIncomingRequests);

router.patch("/:id/status", protect, updateRequestStatus);
router.get("/my-connections", protect, getMyConnections);

module.exports = router;
