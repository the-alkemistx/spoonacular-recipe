const express = require("express");
const { query } = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function parseJsonColumn(value) {
  if (typeof value === "string") {
    return JSON.parse(value);
  }
  return value;
}

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT
        id,
        full_name,
        email,
        cooking_skill_level,
        dietary_preferences,
        allergies,
        preferred_ingredients,
        avoided_ingredients
      FROM users
      WHERE id = ?
      LIMIT 1`,
      [req.user.userId]
    );

    const profile = rows[0];
    if (!profile) {
      return res.status(404).json({ message: "Profile not found." });
    }

    return res.json({
      profile: {
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        cookingSkillLevel: profile.cooking_skill_level,
        dietaryPreferences: parseJsonColumn(profile.dietary_preferences),
        allergies: parseJsonColumn(profile.allergies),
        preferredIngredients: parseJsonColumn(profile.preferred_ingredients),
        avoidedIngredients: parseJsonColumn(profile.avoided_ingredients)
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.put("/", requireAuth, async (req, res, next) => {
  const {
    fullName,
    cookingSkillLevel,
    dietaryPreferences = [],
    allergies = [],
    preferredIngredients = [],
    avoidedIngredients = []
  } = req.body;

  try {
    await query(
      `UPDATE users
      SET
        full_name = COALESCE(?, full_name),
        cooking_skill_level = COALESCE(?, cooking_skill_level),
        dietary_preferences = ?,
        allergies = ?,
        preferred_ingredients = ?,
        avoided_ingredients = ?
      WHERE id = ?`,
      [
        fullName || null,
        cookingSkillLevel || null,
        JSON.stringify(dietaryPreferences),
        JSON.stringify(allergies),
        JSON.stringify(preferredIngredients),
        JSON.stringify(avoidedIngredients),
        req.user.userId
      ]
    );

    return res.json({ message: "Profile updated successfully." });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

