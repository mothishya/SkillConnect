const router = require("express").Router();
const c = require("../controllers/skillController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { skills, idParam } = require("../validators");

router.get("/categories", c.listCategories);
router.use(protect);
router.get("/", validate({ query: skills.search }), c.searchCatalog);
router.get("/mine", c.mySkills);
router.post("/mine", validate({ body: skills.create }), c.addSkill);
router.patch("/mine/:id", validate({ params: idParam, body: skills.update }), c.updateSkill);
router.delete("/mine/:id", validate({ params: idParam }), c.deleteSkill);

module.exports = router;
