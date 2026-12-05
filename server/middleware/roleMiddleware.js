const User = require("../models/User");

const rolebase = (allowedRoles) => {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.user.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You do not have permission.",
        });
      }

      req.user.role = user.role;

      next();

    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Role verification failed",
      });
    }
  };
};

module.exports = { rolebase };