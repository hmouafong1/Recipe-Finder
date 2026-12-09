const express = require("express");
const mysql = require("mysql2");
const session = require("express-session");
const bcrypt = require("bcrypt");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false
    }
}));

const conn = mysql.createConnection({
    host: "127.0.0.1",
    user: "root",
    password: process.env.ROOTPASS,
    database: "recipefinder",
    port: 3306,
    allowPublicKeyRetrieval: true
});

conn.connect(function(err) {
    if (err) {
        console.log("Database connection failed:", err.message);
        return;
    }

    console.log("Database connection established");

    app.listen(PORT, function() {
        console.log("Server running at http://localhost:3000");
    });
});

const protectedPages = [
    "/favorites.html",
    "/my-recipes.html",
    "/add-recipe.html",
    "/edit-recipe.html",
    "/preferences.html"
];

app.use(function(req, res, next) {
    if (protectedPages.includes(req.path.toLowerCase()) && !req.session.userId) {
        return res.redirect("/login.html");
    }

    next();
});

app.use(express.static(path.join(__dirname, "public")));

app.get("/", function(req, res) {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.post("/register", async function(req, res) {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({
            message: "Please fill in all fields."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters."
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 12);

        const sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";

        conn.query(sql, [username, email, hashedPassword], function(err, result) {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "Username or email already exists."
                    });
                }

                return res.status(500).json({
                    message: "Unable to create account."
                });
            }

            res.status(201).json({
                message: "Account created successfully!"
            });
        });
    } catch (err) {
        res.status(500).json({
            message: "Something went wrong."
        });
    }
});
app.post("/login", function(req, res) {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            message: "Please enter your username and password."
        });
    }

    const sql = "SELECT * FROM users WHERE username = ?";

    conn.query(sql, [username], async function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to log in."
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                message: "Incorrect username or password."
            });
        }

        const user = results[0];
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(401).json({
                message: "Incorrect username or password."
            });
        }

        req.session.regenerate(function(err) {
            if (err) {
                return res.status(500).json({
                    message: "Unable to start session."
                });
            }

            req.session.userId = user.id;
            req.session.username = user.username;

            res.json({
                message: "Login successful!",
                username: user.username
            });
        });
    });
});
app.post("/logout", function(req, res) {
    req.session.destroy(function(err) {
        if (err) {
            return res.status(500).json({
                message: "Unable to log out."
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Logged out successfully!"
        });
    });
});

app.get("/session", function(req, res) {
    if (req.session.userId) {
        res.json({
            loggedIn: true,
            username: req.session.username
        });
    } else {
        res.json({
            loggedIn: false
        });
    }
});

function requireLogin(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in to access this feature."
        });
    }

    next();
}
app.get("/api/cuisines", function(req, res) {
    const sql = "SELECT * FROM cuisines ORDER BY name";

    conn.query(sql, function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to load cuisines."
            });
        }

        res.json(results);
    });
});

app.get("/api/categories", function(req, res) {
    const sql = "SELECT * FROM categories ORDER BY name";

    conn.query(sql, function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to load categories."
            });
        }

        res.json(results);
    });
});
app.get("/api/recipes", function(req, res) {
    const { search, cuisine, category, mealType } = req.query;

    let sql = `
        SELECT DISTINCT recipes.*, cuisines.name AS cuisine_name
        FROM recipes
        JOIN cuisines ON recipes.cuisine_id = cuisines.id
        LEFT JOIN recipe_categories ON recipes.id = recipe_categories.recipe_id
        LEFT JOIN categories ON recipe_categories.category_id = categories.id
        WHERE 1 = 1
    `;

    const values = [];

    if (search) {
        sql += " AND recipes.name LIKE ?";
        values.push("%" + search + "%");
    }

    if (cuisine) {
        sql += " AND cuisines.name = ?";
        values.push(cuisine);
    }

    if (category) {
        sql += " AND categories.name = ?";
        values.push(category);
    }

    if (mealType) {
        sql += " AND recipes.meal_type = ?";
        values.push(mealType);
    }

    sql += " ORDER BY recipes.created_at DESC";

    conn.query(sql, values, function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to load recipes."
            });
        }

        res.json(results);
    });
});
app.post("/api/recipes", requireLogin, function(req, res) {
    const {
        name,
        description,
        cuisine_id,
        meal_type,
        ingredients,
        instructions,
        servings,
        prep_time,
        cooking_time,
        difficulty,
        calories,
        protein,
        carbs,
        fats,
        fiber,
        sugar,
        sodium,
        categories
    } = req.body;

    if (!name || !cuisine_id || !meal_type || !ingredients || !instructions) {
        return res.status(400).json({
            message: "Please fill in all required fields."
        });
    }

    const sql = `
        INSERT INTO recipes (
            user_id, name, description, cuisine_id,
            meal_type, ingredients, instructions,
            servings, prep_time, cooking_time, difficulty,
            calories, protein, carbs, fats, fiber, sugar, sodium
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        req.session.userId,
        name,
        description || null,
        cuisine_id,
        meal_type,
        ingredients,
        instructions,
        servings || 1,
        prep_time ?? null,
        cooking_time ?? null,
        difficulty || "Easy",
        calories ?? null,
        protein ?? null,
        carbs ?? null,
        fats ?? null,
        fiber ?? null,
        sugar ?? null,
        sodium ?? null
    ];

    conn.query(sql, values, function(err, result) {
        if (err) {
            return res.status(500).json({
                message: "Unable to save your recipe."
            });
        }

        const recipeId = result.insertId;

        if (Array.isArray(categories) && categories.length > 0) {
            const categoryValues = categories.map(function(categoryId) {
                return [recipeId, categoryId];
            });

            conn.query(
                "INSERT INTO recipe_categories (recipe_id, category_id) VALUES ?",
                [categoryValues],
                function(err) {
                    if (err) {
                        return res.status(500).json({
                            message: "Recipe saved, but categories could not be added."
                        });
                    }

                    res.status(201).json({
                        message: "Your recipe has been saved!",
                        recipeId: recipeId
                    });
                }
            );
        } else {
            res.status(201).json({
                message: "Your recipe has been saved!",
                recipeId: recipeId
            });
        }
    });
});
app.get("/api/recipes/:id", function(req, res) {
    const recipeId = req.params.id;

    const sql = `
        SELECT recipes.*, cuisines.name AS cuisine_name
        FROM recipes
        JOIN cuisines ON recipes.cuisine_id = cuisines.id
        WHERE recipes.id = ?
    `;

    conn.query(sql, [recipeId], function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to load recipe."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Recipe not found."
            });
        }

        res.json(results[0]);
    });
});
app.get("/api/my-recipes", requireLogin, function(req, res) {
    const sql = `
        SELECT recipes.*, cuisines.name AS cuisine_name
        FROM recipes
        JOIN cuisines ON recipes.cuisine_id = cuisines.id
        WHERE recipes.user_id = ?
        ORDER BY recipes.created_at DESC
    `;

    conn.query(sql, [req.session.userId], function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to load your recipes."
            });
        }

        res.json(results);
    });
});
app.delete("/api/recipes/:id", requireLogin, function(req, res) {
    const recipeId = req.params.id;

    const sql = `
        DELETE FROM recipes
        WHERE id = ? AND user_id = ?
    `;

    conn.query(sql, [recipeId, req.session.userId], function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to delete recipe."
            });
        }

        if (results.affectedRows === 0) {
            return res.status(404).json({
                message: "Recipe not found or access denied."
            });
        }

        res.json({
            message: "Your recipe has been deleted."
        });
    });
});



app.put("/api/recipes/:id", requireLogin, async function(req, res) {
    const recipeId = req.params.id;

    const {
        name, description, cuisine_id, meal_type,
        ingredients, instructions, servings, prep_time,
        cooking_time, difficulty, calories, protein,
        carbs, fats, fiber, sugar, sodium, categories
    } = req.body;

    if (!name || !cuisine_id || !meal_type || !ingredients || !instructions) {
        return res.status(400).json({
            message: "Please complete all required fields."
        });
    }

    const db = conn.promise();

    try {
        const sql = `
            UPDATE recipes
            SET name = ?, description = ?, cuisine_id = ?,
                meal_type = ?, ingredients = ?, instructions = ?,
                servings = ?, prep_time = ?, cooking_time = ?,
                difficulty = ?, calories = ?, protein = ?,
                carbs = ?, fats = ?, fiber = ?, sugar = ?, sodium = ?
            WHERE id = ? AND user_id = ?
        `;

        const [results] = await db.query(sql, [
            name, description, cuisine_id, meal_type,
            ingredients, instructions, servings, prep_time,
            cooking_time, difficulty, calories, protein,
            carbs, fats, fiber, sugar, sodium,
            recipeId, req.session.userId
        ]);

        if (results.affectedRows === 0) {
            return res.status(404).json({
                message: "Recipe not found or access denied."
            });
        }

        await db.query(
            "DELETE FROM recipe_categories WHERE recipe_id = ?",
            [recipeId]
        );

        if (Array.isArray(categories) && categories.length > 0) {
            const values = categories.map(function(categoryId) {
                return [recipeId, categoryId];
            });

            await db.query(
                "INSERT INTO recipe_categories (recipe_id, category_id) VALUES ?",
                [values]
            );
        }

        res.json({
            message: "Your recipe has been updated successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update your recipe."
        });
    }
});
app.get("/api/recipes/:id/categories", function(req, res) {
    const sql = `
        SELECT category_id
        FROM recipe_categories
        WHERE recipe_id = ?
    `;

    conn.query(sql, [req.params.id], function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to load categories."
            });
        }

        res.json(results.map(function(category) {
            return category.category_id;
        }));
    });
});



app.get("/api/favorites", requireLogin, function(req, res) {
    const sql = `
        SELECT recipes.*, cuisines.name AS cuisine_name
        FROM favorites
        JOIN recipes ON favorites.recipe_id = recipes.id
        JOIN cuisines ON recipes.cuisine_id = cuisines.id
        WHERE favorites.user_id = ?
        ORDER BY favorites.saved_at DESC
    `;

    conn.query(sql, [req.session.userId], function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to load favorites."
            });
        }

        res.json(results);
    });
});

app.post("/api/favorites/:id", requireLogin, function(req, res) {
    const sql = `
        INSERT INTO favorites (user_id, recipe_id)
        VALUES (?, ?)
    `;

    conn.query(sql, [req.session.userId, req.params.id], function(err) {
        if (err) {
            if (err.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    message: "This recipe is already in your favorites."
                });
            }

            return res.status(500).json({
                message: "Unable to save this recipe."
            });
        }

        res.status(201).json({
            message: "Recipe added to your favorites!"
        });
    });
});

app.delete("/api/favorites/:id", requireLogin, function(req, res) {
    const sql = `
        DELETE FROM favorites
        WHERE user_id = ? AND recipe_id = ?
    `;

    conn.query(sql, [req.session.userId, req.params.id], function(err) {
        if (err) {
            return res.status(500).json({
                message: "Unable to remove this recipe."
            });
        }

        res.json({
            message: "Recipe removed from your favorites."
        });
    });
});
app.get("/api/preferences", requireLogin, function(req, res) {
    const sql = `
        SELECT category_id
        FROM user_preferences
        WHERE user_id = ?
    `;

    conn.query(sql, [req.session.userId], function(err, results) {
        if (err) {
            return res.status(500).json({
                message: "Unable to load preferences."
            });
        }

        res.json(results.map(function(category) {
            return category.category_id;
        }));
    });
});

app.put("/api/preferences", requireLogin, async function(req, res) {
    const categories = req.body.categories;
    const userId = req.session.userId;
    const db = conn.promise();

    if (!Array.isArray(categories)) {
        return res.status(400).json({
            message: "Invalid preferences."
        });
    }

    try {
        await db.query(
            "DELETE FROM user_preferences WHERE user_id = ?",
            [userId]
        );

        if (categories.length > 0) {
            const values = categories.map(function(categoryId) {
                return [userId, categoryId];
            });

            await db.query(
                "INSERT INTO user_preferences (user_id, category_id) VALUES ?",
                [values]
            );
        }

        res.json({
            message: "Your preferences have been saved!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to save preferences."
        });
    }
});