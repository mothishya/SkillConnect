const User = require("../models/User");
const AppError = require("../utils/AppError");
const { verifyJwt } = require("../utils/tokens");

async function resolveUser(token, { socket = false } = {}) {
  const payload = verifyJwt(token);
  // Socket tokens are only valid for the realtime handshake, never for REST calls.
  if ((payload.typ === "socket") !== socket) return null;
  const user = await User.findById(payload.id).select("+tokenVersion");
  if (!user || (user.tokenVersion || 0) !== (payload.tv || 0)) return null;
  return user;
}

const protect = async (req, _res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) return next(new AppError("Please log in to continue.", 401));
  let user;
  try {
    user = await resolveUser(token);
  } catch {
    return next(new AppError("Your session has expired. Please log in again.", 401));
  }
  if (!user) return next(new AppError("Your session has expired. Please log in again.", 401));
  if (user.status === "suspended") {
    return next(new AppError("This account is suspended. Contact the SkillConnect admin team.", 403));
  }
  req.user = user;
  // Light-weight activity tracking (at most once every 5 minutes).
  if (!user.lastActiveAt || Date.now() - user.lastActiveAt.getTime() > 5 * 60 * 1000) {
    User.updateOne({ _id: user._id }, { lastActiveAt: new Date() }).catch(() => {});
  }
  next();
};

const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError("You do not have permission to do this.", 403));
  }
  next();
};

module.exports = { protect, authorize, resolveUser };
