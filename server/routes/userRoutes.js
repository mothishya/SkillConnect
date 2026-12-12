const router = require("express").Router();
const c = require("../controllers/userController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { imageUpload, documentUpload } = require("../middleware/upload");
const { users, idParam } = require("../validators");

router.use(protect);
router.get("/me", c.getMe);
router.patch("/me", validate({ body: users.updateProfile }), c.updateMe);
router.patch("/me/settings", validate({ body: users.settings }), c.updateSettings);
router.post("/me/avatar", imageUpload.single("avatar"), c.uploadAvatar);
router.delete("/me/avatar", c.removeAvatar);
router.post("/me/certificates", documentUpload.single("file"), validate({ body: users.certificate }), c.addCertificate);
router.delete("/me/certificates/:id", validate({ params: idParam }), c.removeCertificate);
router.post("/me/deletion-request", c.requestDeletion);
router.delete("/me/deletion-request", c.cancelDeletion);
router.get("/me/dashboard", c.dashboard);
router.get("/recommendations", c.recommendations);
router.get("/discover", validate({ query: users.discover }), c.discover);
router.get("/:id", validate({ params: idParam }), c.getProfile);

module.exports = router;
