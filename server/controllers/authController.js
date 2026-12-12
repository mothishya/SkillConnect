const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Token = require("../models/Token");
const AuditLog = require("../models/AuditLog");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { env } = require("../config/env");
const { signJwt, randomToken, hashToken, cookieOptions, AUTH_MAX_AGE } = require("../utils/tokens");
const { issueCsrfToken } = require("../middleware/csrf");
const { sendVerificationEmail, sendPasswordResetEmail, isEmailConfigured } = require("../services/emailService");

const setAuthCookie = (res, user) =>
  res.cookie("token", signJwt(user), { ...cookieOptions(), maxAge: AUTH_MAX_AGE });

async function createToken(user, type, ttlMs) {
  await Token.deleteMany({ user: user._id, type });
  const raw = randomToken();
  await Token.create({ user: user._id, type, tokenHash: hashToken(raw), expiresAt: new Date(Date.now() + ttlMs) });
  return raw;
}

async function consumeToken(raw, type) {
  const token = await Token.findOneAndDelete({ tokenHash: hashToken(raw), type, expiresAt: { $gt: new Date() } });
  if (!token) throw new AppError("This link is invalid or has expired.", 400);
  return token;
}

exports.csrf = (req, res) => ok(res, { csrfToken: issueCsrfToken(req, res) });

exports.register = async (req, res) => {
  const { name, email, password, college, department } = req.body;
  if (await User.exists({ email })) throw new AppError("An account with this email already exists.", 409);

  const user = await User.create({ name, email, password, college, department });
  const raw = await createToken(user, "verify_email", 24 * 60 * 60 * 1000);
  await sendVerificationEmail(user, raw);
  AuditLog.create({ actor: user._id, action: "user.registered", targetType: "user", targetId: user._id }).catch(() => {});

  if (env.REQUIRE_EMAIL_VERIFICATION) {
    return ok(res, { requiresVerification: true }, "Account created. Check your email to verify your address.", 201);
  }
  setAuthCookie(res, user);
  return ok(res, { user: user.toJSON() }, "Account created.", 201);
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password +tokenVersion");
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Email or password is incorrect.", 401);
  }
  if (user.status === "suspended") {
    throw new AppError("This account is suspended. Contact the SkillConnect admin team.", 403);
  }
  if (env.REQUIRE_EMAIL_VERIFICATION && !user.isEmailVerified) {
    throw new AppError("Verify your email before logging in. You can request a new link below.", 403);
  }
  user.lastActiveAt = new Date();
  await user.save();
  setAuthCookie(res, user);
  return ok(res, { user: user.toJSON() }, "Logged in.");
};

exports.logout = (_req, res) => {
  res.clearCookie("token", cookieOptions());
  return ok(res, {}, "Logged out.");
};

exports.me = (req, res) => ok(res, { user: req.user.toJSON() });

// Short-lived token for the Socket.IO handshake. Lets the socket authenticate even
// when browsers block third-party cookies (e.g. Safari with the API on another domain).
exports.socketToken = (req, res) =>
  ok(res, { token: jwt.sign({ id: req.user._id.toString(), tv: req.user.tokenVersion || 0, typ: "socket" }, env.JWT_SECRET, { expiresIn: "5m" }) });

exports.verifyEmail = async (req, res) => {
  const token = await consumeToken(req.body.token, "verify_email");
  await User.updateOne({ _id: token.user }, { isEmailVerified: true });
  return ok(res, {}, "Email verified. You can now log in.");
};

exports.resendVerification = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user && !user.isEmailVerified) {
    const raw = await createToken(user, "verify_email", 24 * 60 * 60 * 1000);
    await sendVerificationEmail(user, raw);
  }
  // Same response either way, so the endpoint cannot be used to discover accounts.
  return ok(res, { emailConfigured: isEmailConfigured }, "If that account needs verification, a new link is on its way.");
};

exports.forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user && user.status === "active") {
    const raw = await createToken(user, "reset_password", 30 * 60 * 1000);
    await sendPasswordResetEmail(user, raw);
  }
  return ok(res, { emailConfigured: isEmailConfigured }, "If an account exists for that email, a reset link is on its way.");
};

exports.resetPassword = async (req, res) => {
  const token = await consumeToken(req.body.token, "reset_password");
  const user = await User.findById(token.user).select("+password +tokenVersion");
  if (!user) throw new AppError("This link is invalid or has expired.", 400);
  user.password = req.body.password;
  user.tokenVersion = (user.tokenVersion || 0) + 1; // signs out every other session
  user.isEmailVerified = true; // they proved inbox ownership
  await user.save();
  res.clearCookie("token", cookieOptions());
  return ok(res, {}, "Password updated. Log in with your new password.");
};

exports.changePassword = async (req, res) => {
  const user = await User.findById(req.user._id).select("+password +tokenVersion");
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new AppError("Current password is incorrect.", 400);
  }
  user.password = req.body.newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  setAuthCookie(res, user); // keep this device signed in
  return ok(res, {}, "Password changed. Other devices have been signed out.");
};
