USE recipe_management;

INSERT INTO recipes (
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
  source_url
) VALUES
(
  'seed-veg-bowl',
  'seed',
  'Mediterranean Veggie Bowl',
  'A bright and balanced bowl packed with grains, roasted vegetables, and herbs.',
  'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
  'Mediterranean',
  'Lunch',
  30,
  JSON_ARRAY('vegetarian', 'high-fiber'),
  JSON_ARRAY('quinoa', 'chickpeas', 'cucumber', 'tomatoes', 'olive oil', 'parsley'),
  'Cook quinoa. Roast chickpeas. Combine vegetables, grains, and dressing. Serve chilled or warm.',
  JSON_OBJECT('calories', 480, 'protein', '18g', 'carbs', '52g', 'fat', '19g'),
  'https://example.com/mediterranean-veggie-bowl'
),
(
  'seed-protein-breakfast',
  'seed',
  'Protein Oatmeal with Berries',
  'A quick breakfast recipe designed for busy mornings and balanced nutrition.',
  'https://images.unsplash.com/photo-1517673400267-0251440c45dc?auto=format&fit=crop&w=900&q=80',
  'Global',
  'Breakfast',
  12,
  JSON_ARRAY('vegetarian', 'breakfast'),
  JSON_ARRAY('oats', 'milk', 'berries', 'chia seeds', 'honey'),
  'Simmer oats in milk, top with berries, chia, and honey.',
  JSON_OBJECT('calories', 320, 'protein', '14g', 'carbs', '42g', 'fat', '10g'),
  'https://example.com/protein-oatmeal'
);
