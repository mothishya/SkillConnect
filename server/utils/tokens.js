const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

const signJwt = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role, tv: user.tokenVersion || 0 }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

const verifyJwt = (token) => jwt.verify(token, env.JWT_SECRET);

const randomToken = () => crypto.randomBytes(32).toString("hex");
const hashToken = (t) => crypto.createHash("sha256").update(String(t)).digest("hex");

const cookieOptions = () => {
  const sameSite = env.COOKIE_SAMESITE || (env.isProd ? "none" : "lax");
  return {
    httpOnly: true,
    secure: env.isProd || sameSite === "none",
    sameSite,
    path: "/",
  };
};

const AUTH_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

module.exports = { signJwt, verifyJwt, randomToken, hashToken, cookieOptions, AUTH_MAX_AGE };
