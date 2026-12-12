const router = require("express").Router();
const c = require("../controllers/resourceController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { documentUpload } = require("../middleware/upload");
const { resources, idParam } = require("../validators");

router.use(protect);
router.get("/", validate({ query: resources.list }), c.list);
router.post("/", documentUpload.single("file"), validate({ body: resources.create }), c.create);
router.get("/:id/open", validate({ params: idParam }), c.open);
router.delete("/:id", validate({ params: idParam }), c.remove);

module.exports = router;
