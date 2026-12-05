const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: "SkillConnect API is running!",
    project: "SkillConnect",
  });
};

module.exports = { getHealth };