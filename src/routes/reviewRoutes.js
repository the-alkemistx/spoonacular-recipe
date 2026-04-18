const express = require("express");
const { query } = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router({ mergeParams: true });

router.post("/", requireAuth, async (req, res, next) => {
  const { rating, reviewTitle = null, reviewText = null } = req.body;
  const recipeId = Number(req.params.id);

  if (!Number.isInteger(recipeId)) {
    return res.status(400).json({ message: "Invalid recipe id." });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be between 1 and 5." });
  }

  try {
    const recipes = await query("SELECT id FROM recipes WHERE id = ? LIMIT 1", [recipeId]);
    if (!recipes.length) {
      return res.status(404).json({ message: "Recipe not found." });
    }

    await query(
      `INSERT INTO reviews (user_id, recipe_id, rating, review_title, review_text)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        rating = VALUES(rating),
        review_title = VALUES(review_title),
        review_text = VALUES(review_text)`,
      [req.user.userId, recipeId, rating, reviewTitle, reviewText]
    );

    return res.status(201).json({ message: "Review saved successfully." });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
