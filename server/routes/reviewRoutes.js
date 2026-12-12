const router = require("express").Router();
const c = require("../controllers/reviewController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { reviews, idParam } = require("../validators");

router.use(protect);
router.post("/", validate({ body: reviews.create }), c.create);
router.get("/mine", c.mine);
router.get("/user/:id", validate({ params: idParam }), c.forUser);

module.exports = router;
