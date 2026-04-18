CREATE DATABASE IF NOT EXISTS recipe_management;
USE recipe_management;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  cooking_skill_level ENUM('beginner', 'intermediate', 'advanced') NOT NULL DEFAULT 'beginner',
  dietary_preferences JSON NOT NULL,
  allergies JSON NOT NULL,
  preferred_ingredients JSON NOT NULL,
  avoided_ingredients JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS recipes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  external_id VARCHAR(120) NOT NULL,
  source_provider VARCHAR(50) NOT NULL DEFAULT 'spoonacular',
  title VARCHAR(255) NOT NULL,
  summary TEXT NULL,
  image_url TEXT NULL,
  cuisine_type VARCHAR(120) NULL,
  meal_type VARCHAR(120) NULL,
  cooking_time_minutes INT NULL,
  dietary_tags JSON NOT NULL,
  ingredients JSON NOT NULL,
  instructions MEDIUMTEXT NULL,
  nutrition JSON NOT NULL,
  source_url TEXT NULL,
  last_synced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_recipe_external (external_id, source_provider),
  INDEX idx_recipe_title (title),
  INDEX idx_recipe_filters (cuisine_type, meal_type, cooking_time_minutes)
);

CREATE TABLE IF NOT EXISTS reviews (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  recipe_id BIGINT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  review_title VARCHAR(120) NULL,
  review_text TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_rating_range CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_recipe FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE,
  UNIQUE KEY uq_review_per_user_recipe (user_id, recipe_id)
);

