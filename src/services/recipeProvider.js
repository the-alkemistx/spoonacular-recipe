const { env } = require("../config/env");
const { query } = require("../config/db");

function mapRecipe(payload) {
  return {
    externalId: String(payload.id),
    sourceProvider: env.recipeApiProvider,
    title: payload.title,
    summary: payload.summary || "",
    imageUrl: payload.image || null,
    cuisineType: Array.isArray(payload.cuisines) && payload.cuisines.length ? payload.cuisines[0] : null,
    mealType: Array.isArray(payload.dishTypes) && payload.dishTypes.length ? payload.dishTypes[0] : null,
    cookingTimeMinutes: payload.readyInMinutes || null,
    dietaryTags: payload.diets || [],
    ingredients: Array.isArray(payload.extendedIngredients)
      ? payload.extendedIngredients.map((item) => item.original || item.name).filter(Boolean)
      : [],
    instructions: payload.instructions || "",
    nutrition: payload.nutrition || {},
    sourceUrl: payload.sourceUrl || null
  };
}

async function fetchProviderRecipes(options = {}) {
  if (!env.recipeApiKey) {
    return [];
  }

  const params = new URLSearchParams({
    number: String(options.number || 12),
    addRecipeInformation: "true",
    fillIngredients: "true",
    instructionsRequired: "true",
    addRecipeNutrition: "true"
  });

  if (options.query) {
    params.set("query", options.query);
  }

  if (options.cuisine) {
    params.set("cuisine", options.cuisine);
  }

  if (options.mealType) {
    params.set("type", options.mealType);
  }

  if (options.diet) {
    params.set("diet", options.diet);
  }

  if (options.maxCookingTime) {
    params.set("maxReadyTime", String(options.maxCookingTime));
  }

  const response = await fetch(`${env.recipeApiBaseUrl}/recipes/complexSearch?${params.toString()}`, {
    headers: {
      "x-api-key": env.recipeApiKey
    }
  });

  if (!response.ok) {
    const text = await response.text();
    const error = new Error(`Recipe provider request failed with status ${response.status}: ${text}`);
    error.statusCode = 502;
    throw error;
  }

  const payload = await response.json();
  return (payload.results || []).map(mapRecipe);
}

async function upsertRecipe(recipe) {
  const result = await query(
    `INSERT INTO recipes (
      external_id,
      source_provider,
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
      source_url,
      last_synced_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    ON DUPLICATE KEY UPDATE
      title = VALUES(title),
      summary = VALUES(summary),
      image_url = VALUES(image_url),
      cuisine_type = VALUES(cuisine_type),
      meal_type = VALUES(meal_type),
      cooking_time_minutes = VALUES(cooking_time_minutes),
      dietary_tags = VALUES(dietary_tags),
      ingredients = VALUES(ingredients),
      instructions = VALUES(instructions),
      nutrition = VALUES(nutrition),
      source_url = VALUES(source_url),
      last_synced_at = NOW(),
      id = LAST_INSERT_ID(id)`,
    [
      recipe.externalId,
      recipe.sourceProvider,
      recipe.title,
      recipe.summary,
      recipe.imageUrl,
      recipe.cuisineType,
      recipe.mealType,
      recipe.cookingTimeMinutes,
      JSON.stringify(recipe.dietaryTags),
      JSON.stringify(recipe.ingredients),
      recipe.instructions,
      JSON.stringify(recipe.nutrition),
      recipe.sourceUrl
    ]
  );

  return Number(result.insertId);
}

async function syncRecipesFromProvider(options = {}) {
  const recipes = await fetchProviderRecipes(options);
  const syncedRecipes = [];

  for (const recipe of recipes) {
    const id = await upsertRecipe(recipe);
    syncedRecipes.push({
      id,
      ...recipe
    });
  }

  return syncedRecipes;
}

module.exports = {
  fetchProviderRecipes,
  syncRecipesFromProvider
};
