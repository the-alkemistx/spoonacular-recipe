const state = {
  token: localStorage.getItem("recipe_app_token") || ""
};

const page = document.body.dataset.page;
const toast = document.getElementById("toast");

function notify(message) {
  if (!toast) {
    return;
  }

  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(notify.timeout);
  notify.timeout = setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}

function csvToArray(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getRecipeLink(id) {
  return `/recipe.html?id=${id}`;
}

async function api(path, options = {}) {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {})
  };

  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : {};

  if (!response.ok) {
    throw new Error(payload.message || "Request failed");
  }

  return payload;
}

function setSessionToken(token) {
  state.token = token;
  if (token) {
    localStorage.setItem("recipe_app_token", token);
  } else {
    localStorage.removeItem("recipe_app_token");
  }
}

async function ensureSession() {
  if (!state.token) {
    updateNavigation();
    return;
  }

  try {
    const data = await api("/api/profile");
    state.user = data.profile;
  } catch {
    setSessionToken("");
    state.user = null;
  }

  updateNavigation();
}

function updateNavigation() {
  document.querySelectorAll('.site-nav a[href="/auth.html"]').forEach((link) => {
    link.style.display = state.token ? "none" : "inline-block";
  });

  const nav = document.querySelector(".site-nav");
  if (!nav) {
    return;
  }

  let logoutLink = document.getElementById("logout-link");
  if (state.token) {
    let userInfo = document.getElementById("user-info");
    if (!userInfo) {
      userInfo = document.createElement("span");
      userInfo.id = "user-info";
      userInfo.className = "nav-user-text";
      nav.insertBefore(userInfo, logoutLink || null);
    }

    userInfo.textContent = state.user?.fullName
      ? `Logged in as ${state.user.fullName}`
      : "Logged in";

    if (!logoutLink) {
      logoutLink = document.createElement("a");
      logoutLink.id = "logout-link";
      logoutLink.href = "#";
      logoutLink.textContent = "Logout";
      logoutLink.addEventListener("click", (event) => {
        event.preventDefault();
        setSessionToken("");
        state.user = null;
        updateNavigation();
        notify("Logged out successfully.");
        window.location.href = "/";
      });
      nav.appendChild(logoutLink);
    }
  } else {
    if (logoutLink) {
      logoutLink.remove();
    }
    const userInfo = document.getElementById("user-info");
    if (userInfo) {
      userInfo.remove();
    }
  }
}

function renderRecipeCards(recipes) {
  const container = document.getElementById("recipes");
  if (!container) {
    return;
  }

  container.innerHTML = "";

  if (!recipes.length) {
    container.innerHTML = `<p class="empty-state">No recipes found.</p>`;
    return;
  }

  recipes.forEach((recipe) => {
    const card = document.createElement("article");
    card.className = "recipe-card";
    const dietaryPills = (recipe.dietaryTags || [])
      .map((tag) => `<span class="pill">${tag}</span>`)
      .join("");

    const compatibilityPills = (recipe.compatibilityTags || [])
      .map((tag) => {
        let className = "pill";
        let displayTag = tag;

        if (tag.startsWith("Allergy:")) {
          className = "pill danger";
          displayTag = "⚠️ " + tag;
        } else if (tag.startsWith("Avoids:")) {
          className = "pill warning";
          displayTag = "🚫 " + tag;
        } else if (tag.startsWith("Preferred:")) {
          className = "pill success";
          displayTag = "❤️ " + tag;
        } else if (tag.startsWith("Diet match:")) {
          className = "pill recommended";
          displayTag = "✓ " + tag;
        } else {
          className = "pill recommended";
        }

        return `<span class="${className}">${displayTag}</span>`;
      })
      .join("");

    card.innerHTML = `
      <img src="${recipe.imageUrl || "https://placehold.co/800x600?text=Recipe"}" alt="${recipe.title}" />
      <div class="recipe-card-body">
        <h3>${recipe.title}</h3>
        <div class="meta-row">
          <span>${recipe.cuisineType || "Mixed cuisine"}</span>
          <span>${recipe.mealType || "Any meal"}</span>
          <span>${recipe.cookingTimeMinutes || "?"} min</span>
        </div>
        <p>${recipe.summary || "No summary available."}</p>
        <div class="meta-row">
          ${dietaryPills}
        </div>
        <div class="meta-row">
          ${compatibilityPills}
        </div>
        <p><strong>${recipe.averageRating ? recipe.averageRating.toFixed(1) : "New"}</strong> rating</p>
        <a class="button-link" href="${getRecipeLink(recipe.id)}">View Recipe</a>
      </div>
    `;
    container.appendChild(card);
  });
}

function renderRecipeDetail(recipe) {
  const detailContainer = document.getElementById("recipe-detail");
  if (!detailContainer) {
    return;
  }

  const reviewsHtml = (recipe.reviews || [])
    .map(
      (review) => `
        <article class="review">
          <strong>${review.reviewTitle || "Review"}</strong>
          <p>${review.reviewText || "No written feedback."}</p>
          <small>Rating: ${review.rating}/5 by ${review.userName || "Anonymous"}</small>
        </article>
      `
    )
    .join("");

  detailContainer.className = "recipe-detail";
  detailContainer.innerHTML = `
    <div class="recipe-detail-layout">
      <div>
        <img class="recipe-detail-image" src="${recipe.imageUrl || "https://placehold.co/1200x700?text=Recipe"}" alt="${recipe.title}" />
      </div>
      <div>
        <h1>${recipe.title}</h1>
        <p class="muted">${recipe.summary || "No summary available."}</p>
        <div class="meta-row">
          <span class="pill">${recipe.cuisineType || "Mixed cuisine"}</span>
          <span class="pill">${recipe.mealType || "Flexible"}</span>
          <span class="pill">${recipe.cookingTimeMinutes || "?"} min</span>
        </div>
        <p><a href="/recipes.html">Back to recipes</a></p>
      </div>
      <div>
        <h2>Ingredients</h2>
        <p>${(recipe.ingredients || []).join(", ")}</p>
      </div>
      <div>
        <h2>Instructions</h2>
        <p>${recipe.instructions || "No instructions available."}</p>
      </div>
      <div>
        <h2>Nutrition</h2>
        <pre>${JSON.stringify(recipe.nutrition || {}, null, 2)}</pre>
      </div>
      <div>
        <h2>Reviews</h2>
        ${reviewsHtml || '<p class="empty-state">No reviews yet.</p>'}
      </div>
      ${state.token ? `
        <form id="review-form" class="panel stack">
          <h2>Leave a review</h2>
          <input name="reviewTitle" placeholder="Review title" />
          <select name="rating">
            <option value="5">5</option>
            <option value="4">4</option>
            <option value="3">3</option>
            <option value="2">2</option>
            <option value="1">1</option>
          </select>
          <textarea name="reviewText" rows="4" placeholder="Share your feedback"></textarea>
          <button type="submit">Submit Review</button>
        </form>
      ` : `
        <p class="empty-state"><a href="/auth.html">Login</a> to leave a review.</p>
      `}
    </div>
  `;
}


async function loadRecipeDetail(id) {
  try {
    const data = await api(`/api/recipes/${id}`);
    const recipe = data.recipe;
    renderRecipeDetail(recipe);
    
    // Attach review form handler after rendering
    const reviewForm = document.getElementById("review-form");
    if (reviewForm && state.token) {
      reviewForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const form = new FormData(reviewForm);

        try {
          await api(`/api/recipes/${recipe.id}/reviews`, {
            method: "POST",
            body: JSON.stringify({
              rating: Number(form.get("rating")),
              reviewTitle: form.get("reviewTitle"),
              reviewText: form.get("reviewText")
            })
          });

          notify("Review saved.");
          await loadRecipeDetail(recipe.id);
        } catch (error) {
          notify(error.message);
        }
      });
    }
  } catch (error) {
    notify(error.message);
  }
}

function setAuthSection(section) {
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.target === section);
  });
  document.querySelectorAll(".auth-form").forEach((form) => {
    form.classList.toggle("active-form", form.id === `${section}-form`);
  });
  const note = document.getElementById("auth-switch-note");
  if (note) {
    note.innerHTML = section === "login"
      ? 'Not a user? <button type="button" id="show-register" class="link-button">Sign up</button>'
      : 'Already have an account? <button type="button" id="show-login" class="link-button">Login</button>';
  }
}

async function setupAuthPage() {
  await ensureSession();
  if (state.token) {
    window.location.href = "/profile.html";
    return;
  }

  const registerForm = document.getElementById("register-form");
  const loginForm = document.getElementById("login-form");

  if (!registerForm || !loginForm) {
    console.error("Auth forms not found in DOM");
    return;
  }

  const authTabs = document.querySelectorAll(".auth-tab");
  authTabs.forEach((button) => {
    button.addEventListener("click", (e) => {
      e.preventDefault();
      setAuthSection(button.dataset.target);
    });
  });

  const authSwitch = document.getElementById("auth-switch-note");
  if (authSwitch) {
    authSwitch.addEventListener("click", (event) => {
      if (event.target.matches("#show-register")) {
        event.preventDefault();
        setAuthSection("register");
      }
      if (event.target.matches("#show-login")) {
        event.preventDefault();
        setAuthSection("login");
      }
    });
  }

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const form = new FormData(registerForm);

    try {
      const data = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          fullName: form.get("fullName"),
          email: form.get("email"),
          password: form.get("password"),
          cookingSkillLevel: form.get("cookingSkillLevel")
        })
      });

      setSessionToken(data.token);
      notify("Account created. Loading your profile...");
      
      // Ensure session is loaded before redirecting
      await ensureSession();
      
      setTimeout(() => {
        window.location.href = "/profile.html";
      }, 300);
    } catch (error) {
      notify(error.message);
    }
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const form = new FormData(loginForm);

    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password")
        })
      });

      setSessionToken(data.token);
      notify("Logged in. Loading your profile...");
      
      // Ensure session is loaded before redirecting
      await ensureSession();
      
      setTimeout(() => {
        window.location.href = "/profile.html";
      }, 300);
    } catch (error) {
      notify(error.message);
    }
  });

  console.log("Auth page setup complete");
}

async function setupProfilePage() {
  await ensureSession();
  const profileForm = document.getElementById("profile-form");

  if (!state.token) {
    window.location.href = "/auth.html";
    return;
  }

  if (!profileForm) {
    console.error("Profile form not found");
    return;
  }

  try {
    const data = await api("/api/profile");
    profileForm.fullName.value = data.profile.fullName || "";
    profileForm.cookingSkillLevel.value = data.profile.cookingSkillLevel || "beginner";
    profileForm.dietaryPreferences.value = (data.profile.dietaryPreferences || []).join(", ");
    profileForm.allergies.value = (data.profile.allergies || []).join(", ");
    profileForm.preferredIngredients.value = (data.profile.preferredIngredients || []).join(", ");
    profileForm.avoidedIngredients.value = (data.profile.avoidedIngredients || []).join(", ");
  } catch (error) {
    notify("Error loading profile: " + error.message);
  }

  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      const data = await api("/api/profile", {
        method: "PUT",
        body: JSON.stringify({
          fullName: profileForm.fullName.value,
          cookingSkillLevel: profileForm.cookingSkillLevel.value,
          dietaryPreferences: csvToArray(profileForm.dietaryPreferences.value),
          allergies: csvToArray(profileForm.allergies.value),
          preferredIngredients: csvToArray(profileForm.preferredIngredients.value),
          avoidedIngredients: csvToArray(profileForm.avoidedIngredients.value)
        })
      });

      notify("Profile saved. Redirecting to recipes...");
      setTimeout(() => {
        window.location.href = "/recipes.html";
      }, 500);
    } catch (error) {
      notify(error.message);
    }
  });

  console.log("Profile page setup complete");
}

async function setupRecipesPage() {
  await ensureSession();
  
  const searchForm = document.getElementById("search-form");
  const syncButton = document.getElementById("sync-recipes");

  if (!searchForm) {
    console.error("Search form not found");
    return;
  }

  // Show login prompt for unauthenticated users
  if (!state.token) {
    const promptDiv = document.createElement("div");
    promptDiv.className = "panel";
    promptDiv.innerHTML = `
      <div style="text-align: center; padding: 16px;">
        <p class="muted">💡 <strong>Tip:</strong> <a href="/auth.html">Login</a> to get personalized recipe recommendations based on your dietary preferences and allergies.</p>
      </div>
    `;
    
    const section = document.querySelector(".panel");
    if (section) {
      section.parentNode.insertBefore(promptDiv, section);
    }
  }

  async function searchRecipes(event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const form = new FormData(searchForm);
    const queryParams = new URLSearchParams();
    ["query", "cuisine", "mealType", "diet", "maxCookingTime", "sortBy", "live"].forEach((key) => {
      const value = String(form.get(key) || "").trim();
      if (value) {
        queryParams.set(key, value);
      }
    });

    try {
      const url = `/api/recipes${queryParams.toString() ? "?" + queryParams.toString() : ""}`;
      const data = await api(url);
      renderRecipeCards(data.recipes || []);
      if (data.recipes && data.recipes.length > 0) {
        const message = state.token 
          ? `Found ${data.recipes.length} recipe(s).`
          : `Found ${data.recipes.length} recipe(s). Login for personalized recommendations!`;
        notify(message);
      } else {
        notify("No recipes found. Try different filters.");
      }
    } catch (error) {
      notify(error.message);
    }
  }

  searchForm.addEventListener("submit", searchRecipes);
  
  if (syncButton) {
    syncButton.addEventListener("click", async (e) => {
      e.preventDefault();
      try {
        const data = await api("/api/recipes/refresh", {
          method: "POST",
          body: JSON.stringify({})
        });
        notify(data.message);
        await searchRecipes();
      } catch (error) {
        notify(error.message);
      }
    });
  }

  // Load initial recipes on page load
  await searchRecipes();
  console.log("Recipe page setup complete");
}

async function setupRecipeDetailPage() {
  await ensureSession();
  
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id"));

  if (!Number.isInteger(id)) {
    notify("Invalid recipe id.");
    return;
  }

  await loadRecipeDetail(id);
}

function highlightActiveNav() {
  const currentPath = window.location.pathname;
  document.querySelectorAll(".site-nav a").forEach((link) => {
    if (link.getAttribute("href") === currentPath) {
      link.style.color = "var(--text)";
      link.style.fontWeight = "700";
    }
  });
}

async function initialize() {
  highlightActiveNav();

  if (page === "auth") {
    await setupAuthPage();
  } else if (page === "profile") {
    await setupProfilePage();
  } else if (page === "recipes") {
    await setupRecipesPage();
  } else if (page === "recipe-detail") {
    await setupRecipeDetailPage();
  } else {
    // Home page - just ensure session
    await ensureSession();
  }
}

initialize();