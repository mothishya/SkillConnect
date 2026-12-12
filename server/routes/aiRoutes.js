const router = require("express").Router();
const c = require("../controllers/aiController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimiters");
const { ai } = require("../validators");

router.use(protect);
router.get("/status", c.status);
router.get("/matches", aiLimiter, c.matches);
router.post("/assistant", aiLimiter, validate({ body: ai.assistant }), c.assistant);

module.exports = router;
