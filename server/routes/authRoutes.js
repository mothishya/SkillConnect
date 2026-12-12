const router = require("express").Router();
const c = require("../controllers/authController");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiters");
const { auth } = require("../validators");

router.get("/csrf", c.csrf);
router.post("/register", authLimiter, validate({ body: auth.register }), c.register);
router.post("/login", authLimiter, validate({ body: auth.login }), c.login);
router.post("/logout", c.logout);
router.get("/me", protect, c.me);
router.get("/socket-token", protect, c.socketToken);
router.post("/verify-email", authLimiter, validate({ body: auth.token }), c.verifyEmail);
router.post("/resend-verification", authLimiter, validate({ body: auth.email }), c.resendVerification);
router.post("/forgot-password", authLimiter, validate({ body: auth.email }), c.forgotPassword);
router.post("/reset-password", authLimiter, validate({ body: auth.reset }), c.resetPassword);
router.patch("/change-password", protect, authLimiter, validate({ body: auth.changePassword }), c.changePassword);

module.exports = router;
