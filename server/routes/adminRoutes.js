const express = require("express");

const protect = require("../middleware/authMiddleware");
const { rolebase } = require("../middleware/roleMiddleware");
const { adminDashboard } = require("../controllers/adminController");

const router = express.Router();

router.get(
  "/dashboard",
  protect,
  rolebase(["admin"]),
  adminDashboard
);

module.exports = router;