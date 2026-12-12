const router = require("express").Router();
const { z } = require("zod");
const c = require("../controllers/adminController");
const validate = require("../middleware/validate");
const { protect, authorize } = require("../middleware/auth");
const { admin, idParam } = require("../validators");

// Every admin endpoint is enforced on the server, not just hidden in the UI.
router.use(protect, authorize("admin", "superadmin"));
router.get("/stats", c.stats);
router.get("/users", validate({ query: admin.users }), c.users);
router.patch("/users/:id/status", validate({ params: idParam, body: admin.status }), c.setStatus);
router.patch("/users/:id/role", authorize("superadmin"), validate({ params: idParam, body: admin.role }), c.setRole);
router.delete("/users/:id", validate({ params: idParam }), c.deleteUser);
router.get("/categories", c.categories);
router.post("/categories", validate({ body: admin.category }), c.createCategory);
router.put("/categories/:id", validate({ params: idParam, body: admin.category }), c.updateCategory);
router.delete("/categories/:id", validate({ params: idParam }), c.deleteCategory);
router.get("/sessions", validate({ query: admin.sessionList }), c.sessions);
router.get("/connections", c.connections);
router.get("/reports", validate({ query: admin.reportList }), c.reports);
router.patch("/reports/:id", validate({ params: idParam, body: admin.reportUpdate }), c.updateReport);
router.patch("/reviews/:id/visibility", validate({ params: idParam, body: z.object({ hidden: z.boolean() }) }), c.setReviewVisibility);
router.get("/activity", c.activity);

module.exports = router;
