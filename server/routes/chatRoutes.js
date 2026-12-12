const router = require("express").Router();
const c = require("../controllers/chatController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { documentUpload } = require("../middleware/upload");
const { chat, idParam } = require("../validators");

router.use(protect);
router.get("/", c.list);
router.post("/", validate({ body: chat.start }), c.start);
router.get("/:id/messages", validate({ params: idParam, query: chat.history }), c.messages);
router.post("/:id/messages", validate({ params: idParam }), documentUpload.single("file"), validate({ body: chat.message }), c.send);
router.patch("/:id/read", validate({ params: idParam }), c.markRead);

module.exports = router;
