const mongoose = require("mongoose");
const User = require("../models/User");

// Add a skill
const addSkill = async (req, res) => {
  try {
    const { skill, type } = req.body;

    if (!skill || !type) {
      return res.status(400).json({
        success: false,
        message: "Skill and type are required",
      });
    }

    if (!["offered", "wanted"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type must be offered or wanted",
      });
    }

    const field =
      type === "offered" ? "skillsOffered" : "skillsWanted";

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $addToSet: { [field]: skill.trim() } },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Skill added successfully!",
      user: updatedUser,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error adding skill",
    });
  }
};

const getMySkills = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("skillsOffered skillsWanted");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Skills fetched successfully!",
      skillsOffered: user.skillsOffered,
      skillsWanted: user.skillsWanted,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching skills",
    });
  }
};

const updateSkill = async (req, res) => {
  try {
    const { oldSkill, newSkill, type } = req.body;

    if (!oldSkill || !newSkill || !type) {
      return res.status(400).json({
        success: false,
        message: "Old skill, new skill and type are required",
      });
    }

    if (!["offered", "wanted"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type must be offered or wanted",
      });
    }

    const field =
      type === "offered" ? "skillsOffered" : "skillsWanted";

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const oldName = oldSkill.trim();
    const newName = newSkill.trim();

    const skillIndex = user[field].indexOf(oldName);

    if (skillIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Skill not found",
      });
    }

    if (
      oldName.toLowerCase() !== newName.toLowerCase() &&
      user[field].some(
        (skill) => skill.toLowerCase() === newName.toLowerCase()
      )
    ) {
      return res.status(409).json({
        success: false,
        message: "Skill already exists",
      });
    }

    user[field][skillIndex] = newName;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Skill updated successfully!",
      skillsOffered: user.skillsOffered,
      skillsWanted: user.skillsWanted,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating skill",
    });
  }
};

const deleteSkill = async (req, res) => {
  try {
    const { skill, type } = req.body;

    if (!skill || !type) {
      return res.status(400).json({
        success: false,
        message: "Skill and type are required",
      });
    }

    if (!["offered", "wanted"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type must be offered or wanted",
      });
    }

    const field =
      type === "offered" ? "skillsOffered" : "skillsWanted";

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user[field].includes(skill.trim())) {
      return res.status(404).json({
        success: false,
        message: "Skill not found",
      });
    }

    user[field] = user[field].filter(
      (item) => item !== skill.trim()
    );

    await user.save();

    res.status(200).json({
      success: true,
      message: "Skill deleted successfully!",
      skillsOffered: user.skillsOffered,
      skillsWanted: user.skillsWanted,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting skill",
    });
  }
};

const discoverStudents = async (req, res) => {
  try {
    const { skill } = req.query;

    if (!skill || !skill.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a skill to search",
      });
    }

    const searchSkill = skill.trim();

    if (searchSkill.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Skill search must be 50 characters or fewer",
      });
    }

    // Escape special regular expression characters
    const escapedSkill = searchSkill.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const students = await User.find({
      _id: { $ne: req.user.id },
      skillsOffered: {
        $regex: `^${escapedSkill}$`,
        $options: "i",
      },
    }).select("name email department college bio skillsOffered");

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error discovering students",
    });
  }
};

const getStudentProfile = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const student = await User.findById(id).select(
      "name department college bio skillsOffered skillsWanted createdAt"
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Student profile fetched successfully!",
      student,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching student profile",
    });
  }
};

// Get all students for discovery
const getAllStudents = async (req, res) => {
  try {
    const students = await User.find({
      _id: { $ne: req.user.id },
      role: "student"
    })
      .select("name email department college bio skillsOffered skillsWanted")
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: students.length,
      students
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch students"
    });
  }
};

module.exports = { addSkill, getMySkills, updateSkill, deleteSkill, discoverStudents , getStudentProfile, getAllStudents };
