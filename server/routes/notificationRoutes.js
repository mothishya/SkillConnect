const router = require("express").Router();
const c = require("../controllers/notificationController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { idParam } = require("../validators");

router.use(protect);
router.get("/", c.list);
router.get("/unread-count", c.unreadCount);
router.patch("/read-all", c.markAllRead);
router.patch("/:id/read", validate({ params: idParam }), c.markRead);
router.delete("/:id", validate({ params: idParam }), c.remove);

module.exports = router;
