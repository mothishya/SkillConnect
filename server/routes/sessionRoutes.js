const router = require("express").Router();
const c = require("../controllers/sessionController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { sessions, idParam } = require("../validators");

router.use(protect);
router.get("/", validate({ query: sessions.list }), c.list);
router.post("/", validate({ body: sessions.create }), c.create);
router.patch("/:id/accept", validate({ params: idParam, body: sessions.accept }), c.accept);
router.patch("/:id/reject", validate({ params: idParam }), c.reject);
router.patch("/:id/cancel", validate({ params: idParam, body: sessions.cancel }), c.cancel);
router.patch("/:id/reschedule", validate({ params: idParam, body: sessions.reschedule }), c.reschedule);
router.patch("/:id/complete", validate({ params: idParam }), c.complete);

module.exports = router;
