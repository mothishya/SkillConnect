const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");


const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    // 2. Check if user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // 3. Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Create the new user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    // 5. Send response
    res.status(201).json({
      success: true,
      message: "User registered successfully!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(500).json({
      success: false,
      message: "Server error during registration",
    });
  }
};

const bulkRegisterStudents = async (req, res) => {
  try {
    // Allow this testing API only outside production
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        success: false,
        message: "Bulk registration is disabled in production",
      });
    }

    const { password, students } = req.body;

    if (!password || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "A password of at least 8 characters is required",
      });
    }

    if (!Array.isArray(students) || students.length === 0 || students.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Provide between 1 and 20 students",
      });
    }

    const registered = [];
    const skipped = [];

    for (const student of students) {
      const {
        name,
        email,
        department = "",
        college = "",
        bio = "",
        skillsOffered = [],
        skillsWanted = [],
      } = student;

      if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof email !== "string" ||
        !email.trim()
      ) {
        skipped.push({
          email: email || "Unknown",
          reason: "Name and email are required",
        });
        continue;
      }

      if (
        !Array.isArray(skillsOffered) ||
        !Array.isArray(skillsWanted) ||
        !skillsOffered.every((skill) => typeof skill === "string") ||
        !skillsWanted.every((skill) => typeof skill === "string")
      ) {
        skipped.push({
          email,
          reason: "Skills must be arrays of strings",
        });
        continue;
      }

      const normalizedEmail = email.toLowerCase().trim();

      const existingUser = await User.findOne({
        email: normalizedEmail,
      });

      if (existingUser) {
        skipped.push({
          email: normalizedEmail,
          reason: "Email already registered",
        });
        continue;
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        department,
        college,
        bio,
        skillsOffered: skillsOffered.map((skill) => skill.trim()).filter(Boolean),
        skillsWanted: skillsWanted.map((skill) => skill.trim()).filter(Boolean),
        role: "student",
      });

      registered.push({
        id: user._id,
        name: user.name,
        email: user.email,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Bulk registration completed",
      registeredCount: registered.length,
      skippedCount: skipped.length,
      registered,
      skipped,
    });
  } catch (error) {
    console.error("Bulk registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Error during bulk registration",
    });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // 2. Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // 3. Compare entered password with hashed password
    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
  { id: user._id },
  process.env.JWT_SECRET,
  { expiresIn: "1d" }
);

res.cookie("token", token, {
  httpOnly: true,
  secure: false,
  sameSite: "lax",
  maxAge: 24 * 60 * 60 * 1000,
});

    // 4. Login success
    res.status(200).json({
      success: true,
      message: "Login successful!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      user,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error while fetching profile",
    });
  }
};

const logoutUser = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });

  res.status(200).json({
    success: true,
    message: "Logout successful!",
  });
};

const updateProfile = async (req, res) => {
  try {
    const { name, department, college, bio } = req.body;

    const allowedFields = ["name", "department", "college", "bio"];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== "string") {
          return res.status(400).json({
            success: false,
            message: `${field} must be a string`,
          });
        }

        updates[field] = req.body[field].trim();
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    if (updates.name !== undefined && !updates.name) {
      return res.status(400).json({
        success: false,
        message: "Name cannot be empty",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully!",
      user,
    });

  } catch (error) {
    console.error("Update profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Error updating profile",
    });
  }
};

module.exports = { registerUser, loginUser, getProfile, logoutUser, updateProfile , bulkRegisterStudents };