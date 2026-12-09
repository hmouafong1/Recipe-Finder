const searchForm = document.getElementById("search-form");
const recipeList = document.getElementById("recipe-list");

async function loadFilters() {
    try {
        const cuisineResponse = await fetch("/api/cuisines");
        const categoryResponse = await fetch("/api/categories");

        const cuisines = await cuisineResponse.json();
        const categories = await categoryResponse.json();

        cuisines.forEach(function(cuisine) {
            const option = document.createElement("option");
            option.value = cuisine.name;
            option.textContent = cuisine.name;
            document.getElementById("cuisine").appendChild(option);
        });

        categories.forEach(function(category) {
            const option = document.createElement("option");
            option.value = category.name;
            option.textContent = category.name;
            document.getElementById("category").appendChild(option);
        });

        const params = new URLSearchParams(window.location.search);

        document.getElementById("cuisine").value = params.get("cuisine") || "";
        document.getElementById("category").value = params.get("category") || "";

        loadRecipes();

    } catch (error) {
        recipeList.textContent = "Unable to load recipes right now.";
    }
}

async function loadRecipes() {
    const params = new URLSearchParams({
        search: document.getElementById("search").value,
        cuisine: document.getElementById("cuisine").value,
        category: document.getElementById("category").value,
        mealType: document.getElementById("meal-type").value
    });

    try {
        const response = await fetch("/api/recipes?" + params);

        if (!response.ok) {
            throw new Error("Unable to load recipes");
        }

        const recipes = await response.json();

        recipeList.replaceChildren();

        document.getElementById("recipe-count").textContent =
            recipes.length + " recipes found";

        if (recipes.length === 0) {
            recipeList.textContent =
                "Nothing found just yet. Try something different!";
            return;
        }

        recipes.forEach(function(recipe) {
            const card = document.createElement("div");
            card.className = "recipe-card";

            const title = document.createElement("h3");
            title.textContent = recipe.name;

            const cuisine = document.createElement("p");
            cuisine.textContent = recipe.cuisine_name;

            const description = document.createElement("p");
            description.textContent = recipe.description || "";

            const details = document.createElement("p");
            details.textContent = recipe.meal_type;

            const link = document.createElement("a");
            link.href = "/recipe-details.html?id=" + recipe.id;
            link.className = "button";
            link.textContent = "View Recipe";

            card.append(title, cuisine, description, details, link);
            recipeList.appendChild(card);
        });

    } catch (error) {
        recipeList.textContent = "Unable to load recipes. Please try again.";
    }
}

if (searchForm) {
    searchForm.addEventListener("submit", function(event) {
        event.preventDefault();
        loadRecipes();
    });

    loadFilters();
}
const addRecipeForm = document.getElementById("add-recipe-form");

async function loadRecipeOptions() {
    const cuisineSelect = document.getElementById("cuisine");
    const categoryOptions = document.getElementById("category-options");

    try {
        const cuisineResponse = await fetch("/api/cuisines");
        const categoryResponse = await fetch("/api/categories");

        const cuisines = await cuisineResponse.json();
        const categories = await categoryResponse.json();

        cuisines.forEach(function(cuisine) {
            const option = document.createElement("option");
            option.value = cuisine.id;
            option.textContent = cuisine.name;
            cuisineSelect.appendChild(option);
        });

        categories.forEach(function(category) {
            const label = document.createElement("label");
            const checkbox = document.createElement("input");

            checkbox.type = "checkbox";
            checkbox.name = "categories";
            checkbox.value = category.id;

            label.append(checkbox, " " + category.name);
            categoryOptions.appendChild(label);
        });

    } catch (error) {
        document.getElementById("message").textContent =
            "Unable to load recipe options.";
    }
}

function getNumber(id) {
    const value = document.getElementById(id).value;
    return value === "" ? null : Number(value);
}

function getRecipeData() {
    return {
        name: document.getElementById("name").value.trim(),
        description: document.getElementById("description").value.trim(),
        cuisine_id: getNumber("cuisine"),
        meal_type: document.getElementById("meal-type").value,
        ingredients: document.getElementById("ingredients").value.trim(),
        instructions: document.getElementById("instructions").value.trim(),
        servings: getNumber("servings"),
        prep_time: getNumber("prep-time"),
        cooking_time: getNumber("cooking-time"),
        difficulty: document.getElementById("difficulty").value,
        calories: getNumber("calories"),
        protein: getNumber("protein"),
        carbs: getNumber("carbs"),
        fats: getNumber("fats"),
        fiber: getNumber("fiber"),
        sugar: getNumber("sugar"),
        sodium: getNumber("sodium"),
        categories: Array.from(
            document.querySelectorAll('input[name="categories"]:checked')
        ).map(function(checkbox) {
            return Number(checkbox.value);
        })
    };
}

if (addRecipeForm) {
    loadRecipeOptions();

    addRecipeForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("message");
        const recipe = getRecipeData();

        try {
            const response = await fetch("/api/recipes", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(recipe)
            });

            if (response.status === 401) {
                window.location.href = "/login.html";
                return;
            }

            const data = await response.json();

            message.textContent = data.message;
            message.className = response.ok ? "success" : "error";

            if (response.ok) {
                addRecipeForm.reset();
            }

        } catch (error) {
            message.textContent = "Unable to save your recipe. Please try again.";
            message.className = "error";
        }
    });
}
const recipeDetails = document.getElementById("recipe-details");

async function loadRecipeDetails() {
    const params = new URLSearchParams(window.location.search);
    const recipeId = params.get("id");

    try {
        const response = await fetch("/api/recipes/" + recipeId);

        if (!response.ok) {
            throw new Error("Recipe not found");
        }

        const recipe = await response.json();

        document.getElementById("recipe-name").textContent = recipe.name;
        document.getElementById("recipe-description").textContent = recipe.description;
        document.getElementById("recipe-cuisine").textContent = "Cuisine: " + recipe.cuisine_name;
        document.getElementById("recipe-meal-type").textContent = "Meal: " + recipe.meal_type;

        document.getElementById("recipe-servings").textContent = "Servings: " + recipe.servings;
        document.getElementById("recipe-prep-time").textContent = "Prep Time: " + (recipe.prep_time ?? "N/A") + " min";
        document.getElementById("recipe-cooking-time").textContent = "Cooking Time: " + (recipe.cooking_time ?? "N/A") + " min";
        document.getElementById("recipe-difficulty").textContent = "Difficulty: " + recipe.difficulty;

        document.getElementById("recipe-ingredients").textContent = recipe.ingredients;
        document.getElementById("recipe-instructions").textContent = recipe.instructions;

        document.getElementById("recipe-calories").textContent = "Calories: " + (recipe.calories ?? "N/A");
        document.getElementById("recipe-protein").textContent = "Protein: " + (recipe.protein ?? "N/A") + " g";
        document.getElementById("recipe-carbs").textContent = "Carbs: " + (recipe.carbs ?? "N/A") + " g";
        document.getElementById("recipe-fats").textContent = "Fats: " + (recipe.fats ?? "N/A") + " g";
        document.getElementById("recipe-fiber").textContent = "Fiber: " + (recipe.fiber ?? "N/A") + " g";
        document.getElementById("recipe-sugar").textContent = "Sugar: " + (recipe.sugar ?? "N/A") + " g";
        document.getElementById("recipe-sodium").textContent = "Sodium: " + (recipe.sodium ?? "N/A") + " mg";

    } catch (error) {
        recipeDetails.style.display = "none";
        document.getElementById("message").textContent =
            "Unable to load this recipe.";
    }
}

if (recipeDetails) {
    loadRecipeDetails();
}
const myRecipeList = document.getElementById("my-recipe-list");

async function loadMyRecipes() {
    try {
        const response = await fetch("/api/my-recipes");

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load recipes");
        }

        const recipes = await response.json();

        myRecipeList.replaceChildren();

        if (recipes.length === 0) {
            myRecipeList.textContent =
                "Your collection is empty. Add your first recipe!";
            return;
        }

        recipes.forEach(function(recipe) {
            const card = document.createElement("div");
            card.className = "recipe-card";

            const title = document.createElement("h3");
            title.textContent = recipe.name;

            const cuisine = document.createElement("p");
            cuisine.textContent = recipe.cuisine_name;

            const description = document.createElement("p");
            description.textContent = recipe.description || "";

            const actions = document.createElement("div");
            actions.className = "recipe-actions";

            const viewLink = document.createElement("a");
            viewLink.href = "/recipe-details.html?id=" + recipe.id;
            viewLink.className = "button";
            viewLink.textContent = "View";

            const editLink = document.createElement("a");
            editLink.href = "/edit-recipe.html?id=" + recipe.id;
            editLink.className = "button";
            editLink.textContent = "Edit";

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function() {
                deleteRecipe(recipe.id);
            });

            actions.append(viewLink, editLink, deleteButton);
            card.append(title, cuisine, description, actions);
            myRecipeList.appendChild(card);
        });

    } catch (error) {
        myRecipeList.textContent =
            "Unable to load your recipes. Please try again.";
    }
}

if (myRecipeList) {
    loadMyRecipes();
}
async function deleteRecipe(recipeId) {
    const confirmed = confirm("Are you sure you want to delete this recipe?");

    if (!confirmed) {
        return;
    }

    const message = document.getElementById("message");

    try {
        const response = await fetch("/api/recipes/" + recipeId, {
            method: "DELETE"
        });

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const data = await response.json();

        message.textContent = data.message;
        message.className = response.ok ? "success" : "error";

        if (response.ok) {
            loadMyRecipes();
        }

    } catch (error) {
        message.textContent = "Unable to delete your recipe. Please try again.";
        message.className = "error";
    }
}
const editRecipeForm = document.getElementById("edit-recipe-form");
const editRecipeId = new URLSearchParams(window.location.search).get("id");

async function loadEditRecipe() {
    const message = document.getElementById("message");

    try {
        await loadRecipeOptions();

        const response = await fetch("/api/recipes/" + editRecipeId);
        const categoryResponse = await fetch(
            "/api/recipes/" + editRecipeId + "/categories"
        );

        if (!response.ok || !categoryResponse.ok) {
            throw new Error("Unable to load recipe");
        }

        const recipe = await response.json();
        const categories = await categoryResponse.json();

        document.getElementById("name").value = recipe.name;
        document.getElementById("description").value = recipe.description ?? "";
        document.getElementById("cuisine").value = recipe.cuisine_id;
        document.getElementById("meal-type").value = recipe.meal_type;
        document.getElementById("ingredients").value = recipe.ingredients;
        document.getElementById("instructions").value = recipe.instructions;
        document.getElementById("servings").value = recipe.servings ?? "";
        document.getElementById("prep-time").value = recipe.prep_time ?? "";
        document.getElementById("cooking-time").value = recipe.cooking_time ?? "";
        document.getElementById("difficulty").value = recipe.difficulty ?? "";
        document.getElementById("calories").value = recipe.calories ?? "";
        document.getElementById("protein").value = recipe.protein ?? "";
        document.getElementById("carbs").value = recipe.carbs ?? "";
        document.getElementById("fats").value = recipe.fats ?? "";
        document.getElementById("fiber").value = recipe.fiber ?? "";
        document.getElementById("sugar").value = recipe.sugar ?? "";
        document.getElementById("sodium").value = recipe.sodium ?? "";

        document.querySelectorAll('input[name="categories"]').forEach(function(checkbox) {
            checkbox.checked = categories.includes(Number(checkbox.value));
        });

        editRecipeForm.querySelector('button[type="submit"]').disabled = false;

    } catch (error) {
        message.textContent = "Unable to load your recipe.";
        message.className = "error";
    }
}

if (editRecipeForm) {
    editRecipeForm.querySelector('button[type="submit"]').disabled = true;

    loadEditRecipe();

    editRecipeForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("message");
        const recipe = getRecipeData();

        try {
            const response = await fetch("/api/recipes/" + editRecipeId, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(recipe)
            });

            if (response.status === 401) {
                window.location.href = "/login.html";
                return;
            }

            const data = await response.json();

            message.textContent = data.message;
            message.className = response.ok ? "success" : "error";

            if (response.ok) {
                setTimeout(function() {
                    window.location.href = "/my-recipes.html";
                }, 1500);
            }

        } catch (error) {
            message.textContent = "Unable to update your recipe.";
            message.className = "error";
        }
    });
}
const saveFavoriteButton = document.getElementById("save-favorite");
const favoritesList = document.getElementById("favorites-list");

if (saveFavoriteButton) {
    saveFavoriteButton.addEventListener("click", async function() {
        const recipeId = new URLSearchParams(window.location.search).get("id");
        const message = document.getElementById("message");

        try {
            const response = await fetch("/api/favorites/" + recipeId, {
                method: "POST"
            });

            if (response.status === 401) {
                window.location.href = "/login.html";
                return;
            }

            const data = await response.json();

            message.textContent = data.message;
            message.className = response.ok ? "success" : "error";

        } catch (error) {
            message.textContent = "Unable to save this recipe.";
            message.className = "error";
        }
    });
}

async function loadFavorites() {
    try {
        const response = await fetch("/api/favorites");

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load favorites");
        }

        const recipes = await response.json();

        favoritesList.replaceChildren();

        if (recipes.length === 0) {
            favoritesList.textContent =
                "You haven't saved any favorites yet!";
            return;
        }

        recipes.forEach(function(recipe) {
            const card = document.createElement("div");
            card.className = "recipe-card";

            const title = document.createElement("h3");
            title.textContent = recipe.name;

            const cuisine = document.createElement("p");
            cuisine.textContent = recipe.cuisine_name;

            const description = document.createElement("p");
            description.textContent = recipe.description || "";

            const actions = document.createElement("div");
            actions.className = "recipe-actions";

            const viewLink = document.createElement("a");
            viewLink.href = "/recipe-details.html?id=" + recipe.id;
            viewLink.className = "button";
            viewLink.textContent = "View Recipe";

            const removeButton = document.createElement("button");
            removeButton.className = "delete-button";
            removeButton.textContent = "Remove";

            removeButton.addEventListener("click", function() {
                removeFavorite(recipe.id);
            });

            actions.append(viewLink, removeButton);
            card.append(title, cuisine, description, actions);
            favoritesList.appendChild(card);
        });

    } catch (error) {
        favoritesList.textContent = "Unable to load your favorites.";
    }
}

async function removeFavorite(recipeId) {
    const message = document.getElementById("message");

    try {
        const response = await fetch("/api/favorites/" + recipeId, {
            method: "DELETE"
        });

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        const data = await response.json();

        message.textContent = data.message;
        message.className = response.ok ? "success" : "error";

        if (response.ok) {
            loadFavorites();
        }

    } catch (error) {
        message.textContent = "Unable to remove this recipe.";
        message.className = "error";
    }
}

if (favoritesList) {
    loadFavorites();
}
const preferencesForm = document.getElementById("preferences-form");

async function loadPreferences() {
    const preferenceOptions = document.getElementById("preference-options");
    const message = document.getElementById("message");

    try {
        const categoryResponse = await fetch("/api/categories");
        const preferenceResponse = await fetch("/api/preferences");

        if (preferenceResponse.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        if (!categoryResponse.ok || !preferenceResponse.ok) {
            throw new Error("Unable to load preferences");
        }

        const categories = await categoryResponse.json();
        const preferences = await preferenceResponse.json();

        preferenceOptions.replaceChildren();

        categories.forEach(function(category) {
            const label = document.createElement("label");
            const checkbox = document.createElement("input");

            checkbox.type = "checkbox";
            checkbox.name = "preferences";
            checkbox.value = category.id;
            checkbox.checked = preferences.includes(Number(category.id));

            label.append(checkbox, " " + category.name);
            preferenceOptions.appendChild(label);
        });

        preferencesForm.querySelector('button[type="submit"]').disabled = false;

    } catch (error) {
        message.textContent = "Unable to load your preferences.";
        message.className = "error";
    }
}

if (preferencesForm) {
    preferencesForm.querySelector('button[type="submit"]').disabled = true;

    loadPreferences();

    preferencesForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("message");

        const categories = Array.from(
            document.querySelectorAll('input[name="preferences"]:checked')
        ).map(function(checkbox) {
            return Number(checkbox.value);
        });

        try {
            const response = await fetch("/api/preferences", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ categories })
            });

            if (response.status === 401) {
                window.location.href = "/login.html";
                return;
            }

            const data = await response.json();

            message.textContent = data.message;
            message.className = response.ok ? "success" : "error";

        } catch (error) {
            message.textContent = "Unable to save your preferences.";
            message.className = "error";
        }
    });
}