const { rateLimit } = require("express-rate-limit");

const isTest = process.env.NODE_ENV === "test";
const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => isTest,
    message: { success: false, message },
  });

module.exports = {
  apiLimiter: make(15 * 60 * 1000, 600, "Too many requests. Please slow down."),
  authLimiter: make(15 * 60 * 1000, 20, "Too many attempts. Try again in 15 minutes."),
  aiLimiter: make(60 * 1000, 6, "The AI assistant is busy. Wait a minute and try again."),
};
