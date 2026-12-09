async function checkSession() {
    const accountLinks = document.getElementById("account-links");

    if (!accountLinks) {
        return;
    }

    try {
        const response = await fetch("/session");
        const data = await response.json();

        if (data.loggedIn) {
            accountLinks.replaceChildren();

            const greeting = document.createElement("span");
            greeting.textContent = "Hi, " + data.username + "!";

            const logoutButton = document.createElement("button");
            logoutButton.textContent = "Log Out";
            logoutButton.className = "button";
            logoutButton.addEventListener("click", logout);

            accountLinks.append(greeting, logoutButton);
        }
    } catch (error) {
        console.log("Unable to check login status.");
    }
}

async function logout() {
    try {
        const response = await fetch("/logout", {
            method: "POST"
        });

        if (response.ok) {
            window.location.href = "/login.html";
        }
    } catch (error) {
        alert("Unable to log out. Please try again.");
    }
}

checkSession();
async function loadCuisines() {
    const cuisineList = document.getElementById("cuisine-list");

    if (!cuisineList) {
        return;
    }

    try {
        const response = await fetch("/api/cuisines");
        const cuisines = await response.json();

        cuisines.forEach(function(cuisine) {
            const card = document.createElement("a");

            card.className = "category-card";
            card.href = "/recipes.html?cuisine=" + encodeURIComponent(cuisine.name);

            const title = document.createElement("h3");
            title.textContent = cuisine.name;

            card.appendChild(title);
            cuisineList.appendChild(card);
        });
    } catch (error) {
        cuisineList.textContent = "Unable to load cuisines right now.";
    }
}

loadCuisines();