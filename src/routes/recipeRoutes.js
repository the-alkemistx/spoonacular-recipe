const express = require("express");
const jwt = require("jsonwebtoken");
const { env } = require("../config/env");
const { query } = require("../config/db");
const reviewRoutes = require("./reviewRoutes");
const { syncRecipesFromProvider } = require("../services/recipeProvider");

const router = express.Router();

function parseJsonColumn(value) {
  if (typeof value === "string") {
    return JSON.parse(value);
  }
  return value;
}

async function getProfileFromRequest(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return null;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const rows = await query(
      `SELECT
        cooking_skill_level,
        dietary_preferences,
        allergies,
        preferred_ingredients,
        avoided_ingredients
      FROM users
      WHERE id = ?
      LIMIT 1`,
      [decoded.userId]
    );

    const profile = rows[0];
    if (!profile) {
      return null;
    }

    return {
      cookingSkillLevel: profile.cooking_skill_level,
      dietaryPreferences: parseJsonColumn(profile.dietary_preferences),
      allergies: parseJsonColumn(profile.allergies),
      preferredIngredients: parseJsonColumn(profile.preferred_ingredients),
      avoidedIngredients: parseJsonColumn(profile.avoided_ingredients)
    };
  } catch {
    return null;
  }
}

function buildCompatibilityTags(recipe, profile) {
  if (!profile) {
    return [];
  }

  const tags = [];
  const lowerDiet = (recipe.dietaryTags || []).map((item) => String(item).toLowerCase());
  const lowerIngredients = (recipe.ingredients || []).map((item) => String(item).toLowerCase());
  const preferred = (profile.preferredIngredients || []).map((item) => String(item).toLowerCase());
  const avoided = (profile.avoidedIngredients || []).map((item) => String(item).toLowerCase());
  const allergies = (profile.allergies || []).map((item) => String(item).toLowerCase());
  const dietaryPrefs = (profile.dietaryPreferences || []).map((item) => String(item).toLowerCase());

  const allergyMatches = allergies.filter((ingredient) => lowerIngredients.includes(ingredient));
  if (allergyMatches.length) {
    tags.push(`Allergy: ${allergyMatches.slice(0, 2).join(", ")}`);
  }

  const dietMatches = dietaryPrefs.filter((pref) => lowerDiet.includes(pref));
  if (dietMatches.length) {
    tags.push(`Diet match: ${dietMatches.join(", ")}`);
  }

  const preferredMatches = preferred.filter((ingredient) => lowerIngredients.includes(ingredient));
  if (preferredMatches.length) {
    tags.push(`Preferred: ${preferredMatches.slice(0, 2).join(", ")}`);
  }

  const avoidedMatches = avoided.filter((ingredient) => lowerIngredients.includes(ingredient));
  if (avoidedMatches.length) {
    tags.push(`Avoids: ${avoidedMatches.slice(0, 2).join(", ")}`);
  }

  return tags;
}

router.get("/", async (req, res, next) => {
  const {
    query: search = "",
    cuisine = "",
    mealType = "",
    diet = "",
    maxCookingTime = "",
    live = "",
    sortBy = ""
  } = req.query;

  try {
    const profile = await getProfileFromRequest(req);

    if (String(live).toLowerCase() === "true") {
      try {
        await syncRecipesFromProvider({
          query: search,
          cuisine,
          mealType,
          diet,
          maxCookingTime: maxCookingTime ? Number(maxCookingTime) : undefined,
          number: 12
        });
      } catch (syncError) {
        console.warn("Recipe sync failed, falling back to cache:", syncError.message);
      }
    }

    const profilePreferred = (profile?.preferredIngredients || []).map((item) => String(item).toLowerCase());
    const profileAllergies = (profile?.allergies || []).map((item) => String(item).toLowerCase());
    const profileAvoided = (profile?.avoidedIngredients || []).map((item) => String(item).toLowerCase());
    const profileDietary = (profile?.dietaryPreferences || []).map((item) => String(item).toLowerCase());

    const isDefaultBrowse = !search && !cuisine && !mealType && !diet && !maxCookingTime;
    const resultLimit = isDefaultBrowse ? 3 : 30;

    const params = [
      search,
      search,
      search,
      cuisine,
      cuisine,
      mealType,
      mealType,
      diet,
      diet,
      maxCookingTime,
      Number(maxCookingTime || 0),
      resultLimit
    ];

    const rows = await query(
      `SELECT
        r.id,
        r.title,
        r.summary,
        r.image_url,
        r.cuisine_type,
        r.meal_type,
        r.cooking_time_minutes,
        r.dietary_tags,
        r.ingredients,
        COALESCE(AVG(rv.rating), 0) AS average_rating,
        COUNT(rv.id) AS total_reviews
      FROM recipes r
      LEFT JOIN reviews rv ON rv.recipe_id = r.id
      WHERE
        (? = '' OR r.title LIKE CONCAT('%', ?, '%') OR r.summary LIKE CONCAT('%', ?, '%'))
        AND (? = '' OR r.cuisine_type = ?)
        AND (? = '' OR r.meal_type = ?)
        AND (? = '' OR JSON_SEARCH(r.dietary_tags, 'one', ?) IS NOT NULL)
        AND (? = '' OR r.cooking_time_minutes <= ?)
      GROUP BY r.id
      ORDER BY average_rating DESC, r.updated_at DESC
      LIMIT ?`,
      params
    );

    const recipes = rows.map((row) => {
      const dietaryTags = parseJsonColumn(row.dietary_tags);
      const ingredients = parseJsonColumn(row.ingredients);
      const compatibilityTags = buildCompatibilityTags({ dietaryTags, ingredients }, profile);
      return {
        id: row.id,
        title: row.title,
        summary: row.summary,
        imageUrl: row.image_url,
        cuisineType: row.cuisine_type,
        mealType: row.meal_type,
        cookingTimeMinutes: row.cooking_time_minutes,
        dietaryTags,
        ingredients,
        averageRating: Number(row.average_rating),
        totalReviews: Number(row.total_reviews),
        compatibilityTags,
        compatibilityScore: compatibilityTags.length
      };
    });

    const key = String(sortBy).toLowerCase();
    if (key === "ratingasc") {
      recipes.sort((a, b) => a.averageRating - b.averageRating);
    } else if (key === "ratingdesc") {
      recipes.sort((a, b) => b.averageRating - a.averageRating);
    } else if (key === "timeasc") {
      recipes.sort((a, b) => a.cookingTimeMinutes - b.cookingTimeMinutes);
    } else if (key === "timedesc") {
      recipes.sort((a, b) => b.cookingTimeMinutes - a.cookingTimeMinutes);
    } else if (key === "titleasc") {
      recipes.sort((a, b) => a.title.localeCompare(b.title));
    } else if (key === "titledesc") {
      recipes.sort((a, b) => b.title.localeCompare(a.title));
    } else if (key === "profile") {
      recipes.sort((a, b) => b.compatibilityScore - a.compatibilityScore || b.averageRating - a.averageRating);
    }

    return res.json({
      recipes
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const syncedRecipes = await syncRecipesFromProvider(req.body || {});
    return res.json({
      message: syncedRecipes.length
        ? `Recipe cache refreshed. ${syncedRecipes.length} recipes synced.`
        : "Recipe provider is not configured, so only local cached recipes are available."
    });
  } catch (error) {
    console.warn("Recipe refresh failed, returning cached recipes:", error.message);
    return res.json({
      message: "Recipe refresh failed, but cached recipes are still available.",
      error: error.message
    });
  }
});

router.get("/:id", async (req, res, next) => {
  const recipeId = Number(req.params.id);

  if (!Number.isInteger(recipeId)) {
    return res.status(400).json({ message: "Invalid recipe id." });
  }

  try {
    const rows = await query(
      `SELECT
        id,
        title,
        summary,
        image_url,
        cuisine_type,
        meal_type,
        cooking_time_minutes,
        dietary_tags,
        ingredients,
        instructions,
        nutrition,
        source_url
      FROM recipes
      WHERE id = ?
      LIMIT 1`,
      [recipeId]
    );

    const recipe = rows[0];
    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found." });
    }

    const reviews = await query(
      `SELECT
        rv.rating,
        rv.review_title,
        rv.review_text,
        rv.created_at,
        u.full_name
      FROM reviews rv
      INNER JOIN users u ON u.id = rv.user_id
      WHERE rv.recipe_id = ?
      ORDER BY rv.updated_at DESC`,
      [recipeId]
    );

    return res.json({
      recipe: {
        id: recipe.id,
        title: recipe.title,
        summary: recipe.summary,
        imageUrl: recipe.image_url,
        cuisineType: recipe.cuisine_type,
        mealType: recipe.meal_type,
        cookingTimeMinutes: recipe.cooking_time_minutes,
        dietaryTags: parseJsonColumn(recipe.dietary_tags),
        ingredients: parseJsonColumn(recipe.ingredients),
        instructions: recipe.instructions,
        nutrition: parseJsonColumn(recipe.nutrition),
        sourceUrl: recipe.source_url,
        reviews: reviews.map((review) => ({
          rating: review.rating,
          reviewTitle: review.review_title,
          reviewText: review.review_text,
          createdAt: review.created_at,
          userName: review.full_name
        }))
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.use("/:id/reviews", reviewRoutes);

module.exports = router;
