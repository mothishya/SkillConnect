const router = require("express").Router();
const c = require("../controllers/reportController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { reports } = require("../validators");

router.use(protect);
router.post("/", validate({ body: reports.create }), c.create);
router.get("/mine", c.mine);

module.exports = router;
