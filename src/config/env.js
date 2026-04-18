const dotenv = require("dotenv");

dotenv.config();

function parseNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseNumber(process.env.PORT, 3000),
  appOrigin: process.env.APP_ORIGIN || "http://localhost:3000",
  dbHost: process.env.DB_HOST || "127.0.0.1",
  dbPort: parseNumber(process.env.DB_PORT, 3306),
  dbName: process.env.DB_NAME || "recipe_management",
  dbUser: process.env.DB_USER || "root",
  dbPassword: process.env.DB_PASSWORD || "",
  jwtSecret: process.env.JWT_SECRET || "development-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  recipeApiProvider: process.env.RECIPE_API_PROVIDER || "spoonacular",
  recipeApiBaseUrl: process.env.RECIPE_API_BASE_URL || "https://api.spoonacular.com",
  recipeApiKey: process.env.RECIPE_API_KEY || "",
  recipeCacheTtlMinutes: parseNumber(process.env.RECIPE_CACHE_TTL_MINUTES, 720)
};

module.exports = { env };

