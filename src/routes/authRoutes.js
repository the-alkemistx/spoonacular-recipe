const express = require("express");
const bcrypt = require("bcryptjs");
const { query } = require("../config/db");
const { signToken } = require("../utils/token");

const router = express.Router();

router.post("/register", async (req, res, next) => {
  const { fullName, email, password, cookingSkillLevel = "beginner" } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const validSkillLevels = ["beginner", "intermediate", "advanced"];
  const skillLevel = validSkillLevels.includes(cookingSkillLevel) ? cookingSkillLevel : "beginner";

  if (!fullName || !normalizedEmail || !password) {
    return res.status(400).json({ message: "Full name, email, and password are required." });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ message: "Please provide a valid email address." });
  }

  if (String(password).length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters long." });
  }

  try {
    const existing = await query("SELECT id FROM users WHERE email = ?", [normalizedEmail]);
    if (existing.length) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (
        full_name,
        email,
        password_hash,
        cooking_skill_level,
        dietary_preferences,
        allergies,
        preferred_ingredients,
        avoided_ingredients
      ) VALUES (?, ?, ?, ?, JSON_ARRAY(), JSON_ARRAY(), JSON_ARRAY(), JSON_ARRAY())`,
      [fullName, normalizedEmail, passwordHash, skillLevel]
    );

    const token = signToken({
      userId: Number(result.insertId),
      email: normalizedEmail
    });

    return res.status(201).json({
      message: "Registration successful.",
      token
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (!normalizedEmail || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  try {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }
    const rows = await query(
      "SELECT id, email, password_hash FROM users WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const token = signToken({
      userId: Number(user.id),
      email: user.email
    });

    return res.json({
      message: "Login successful.",
      token
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
