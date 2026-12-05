const adminDashboard = (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to SkillConnect Admin Dashboard!",
    role: req.user.role,
  });
};

module.exports = { adminDashboard };
