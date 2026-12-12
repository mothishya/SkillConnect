const router = require("express").Router();
const { health } = require("../controllers/healthController");

router.get("/health", health);
router.use("/auth", require("./authRoutes"));
router.use("/users", require("./userRoutes"));
router.use("/skills", require("./skillRoutes"));
router.use("/connections", require("./connectionRoutes"));
router.use("/conversations", require("./chatRoutes"));
router.use("/sessions", require("./sessionRoutes"));
router.use("/reviews", require("./reviewRoutes"));
router.use("/notifications", require("./notificationRoutes"));
router.use("/resources", require("./resourceRoutes"));
router.use("/reports", require("./reportRoutes"));
router.use("/ai", require("./aiRoutes"));
router.use("/admin", require("./adminRoutes"));

module.exports = router;
