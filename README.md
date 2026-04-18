# Recipe Management System

A production-ready recipe management application with user profiles, personalized recipe discovery, external API integration, search and filtering, and recipe ratings/reviews.

## Features

- **User Authentication**: Registration and login with JWT tokens
- **User Profiles**: Dietary preferences, allergies, cooking skill levels
- **Recipe Discovery**: Search and filter recipes by cuisine, meal type, cooking time
- **External Integration**: Spoonacular API with MySQL caching
- **Review System**: Rate and review recipes with average ratings
- **Responsive Frontend**: Vanilla JavaScript with modern UI

## Stack

- **Frontend**: HTML, CSS, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Authentication**: JWT
- **External API**: Spoonacular
- **Security**: Helmet, CORS, Rate Limiting

## Project Structure

```
.
├── db/
│   ├── schema.sql          # Database schema
│   └── seed.sql            # Sample data
├── public/
│   ├── index.html          # Homepage
│   ├── auth.html           # Login/Register
│   ├── profile.html        # User profile
│   ├── recipes.html        # Recipe list
│   ├── recipe.html         # Recipe detail
│   ├── app.js              # Frontend JavaScript
│   └── styles.css          # Styles
├── src/
│   ├── config/
│   │   ├── db.js           # Database connection
│   │   └── env.js          # Environment variables
│   ├── middleware/
│   │   ├── auth.js         # JWT authentication
│   │   └── errorHandler.js # Error handling
│   ├── routes/
│   │   ├── authRoutes.js   # Auth endpoints
│   │   ├── healthRoutes.js # Health check
│   │   ├── profileRoutes.js# Profile management
│   │   ├── recipeRoutes.js # Recipe operations
│   │   └── reviewRoutes.js # Review system
│   ├── services/
│   │   └── recipeProvider.js # External API client
│   ├── utils/
│   │   └── token.js        # JWT utilities
│   ├── app.js              # Express app setup
│   └── server.js           # Server entry point
├── tests/
│   └── health.test.js      # Basic tests
├── .env                    # Environment variables
├── .env.example            # Environment template
├── .editorconfig           # Code style configuration
├── .gitignore              # Git ignore rules
├── LICENSE                 # MIT License
├── package.json            # Dependencies and scripts
├── Procfile                # Heroku deployment
└── README.md               # This file
```

## Quick Start

### Prerequisites

- Node.js >= 20.0.0
- MySQL 8.0+
- npm or yarn

### Installation

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd recipe-management-system
   npm install
   ```

2. **Environment setup**:
   ```bash
   cp .env.example .env
   # Edit .env with your MySQL credentials and Spoonacular API key
   ```

3. **Database setup**:
   ```bash
   # Create MySQL database
   mysql -u root -p
   CREATE DATABASE recipe_management;
   exit

   # Run schema and seed
   mysql -u root -p recipe_management < db/schema.sql
   mysql -u root -p recipe_management < db/seed.sql
   ```

4. **Start the application**:
   ```bash
   npm start
   # or for development
   npm run dev
   ```

5. **Access the app**:
   - Frontend: http://localhost:3000
   - Health check: http://localhost:3000/health

## API Documentation

### Authentication

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "securepassword",
  "cookingSkillLevel": "intermediate",
  "dietaryPreferences": ["vegetarian"],
  "allergies": ["nuts"],
  "preferredIngredients": ["tomatoes", "basil"],
  "avoidedIngredients": ["onions"]
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securepassword"
}
```

### Profile Management

#### Get Profile
```http
GET /api/profile
Authorization: Bearer <jwt-token>
```

#### Update Profile
```http
PUT /api/profile
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "cookingSkillLevel": "advanced",
  "dietaryPreferences": ["vegan"],
  "allergies": ["dairy"],
  "preferredIngredients": ["spinach", "tofu"],
  "avoidedIngredients": ["meat"]
}
```

### Recipes

#### Get Recipes
```http
GET /api/recipes?query=pasta&cuisine=italian&mealType=lunch&maxCookingTime=30
```

#### Get Recipe by ID
```http
GET /api/recipes/:id
```

#### Refresh Recipes (Admin)
```http
POST /api/recipes/refresh
```

### Reviews

#### Add Review
```http
POST /api/recipes/:id/reviews
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "rating": 5,
  "reviewTitle": "Amazing!",
  "reviewText": "Best recipe ever"
}
```

### Health Check

#### System Health
```http
GET /health
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `3000` |
| `APP_ORIGIN` | Frontend origin | `http://localhost:3000` |
| `DB_HOST` | MySQL host | `127.0.0.1` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_NAME` | Database name | `recipe_management` |
| `DB_USER` | MySQL user | `root` |
| `DB_PASSWORD` | MySQL password | `` |
| `JWT_SECRET` | JWT signing secret | `development-secret-change-me` |
| `JWT_EXPIRES_IN` | JWT expiration | `7d` |
| `RECIPE_API_PROVIDER` | External API provider | `spoonacular` |
| `RECIPE_API_BASE_URL` | API base URL | `https://api.spoonacular.com` |
| `RECIPE_API_KEY` | API key | `` |
| `RECIPE_CACHE_TTL_MINUTES` | Cache TTL | `720` |

## Development

### Available Scripts

- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server
- `npm test` - Run tests
- `npm run lint` - Check code syntax

### Testing

```bash
npm test
```

### Code Quality

```bash
npm run lint
```

## Deployment

### Heroku

1. Set environment variables in Heroku dashboard
2. Use a managed MySQL database (e.g., ClearDB, JawsDB)
3. Deploy using the Procfile

### Production Checklist

- [ ] Set strong `JWT_SECRET`
- [ ] Configure production database
- [ ] Set valid `RECIPE_API_KEY`
- [ ] Enable HTTPS
- [ ] Configure proper `APP_ORIGIN`
- [ ] Set `NODE_ENV=production`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details
