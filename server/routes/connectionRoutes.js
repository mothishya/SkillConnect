const router = require("express").Router();
const { z } = require("zod");
const c = require("../controllers/connectionController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { connections, idParam, objectId } = require("../validators");

router.use(protect);
router.get("/", validate({ query: connections.list }), c.list);
router.get("/counts", c.counts);
router.get("/status/:userId", validate({ params: z.object({ userId: objectId }) }), c.status);
router.post("/", validate({ body: connections.create }), c.send);
router.patch("/:id/accept", validate({ params: idParam }), c.accept);
router.patch("/:id/reject", validate({ params: idParam }), c.reject);
router.delete("/:id", validate({ params: idParam }), c.remove);

module.exports = router;
