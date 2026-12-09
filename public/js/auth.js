const registerForm = document.getElementById("register-form");
const loginForm = document.getElementById("login-form");
const message = document.getElementById("message");

if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            const response = await fetch("/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ username, email, password })
            });

            const data = await response.json();

            message.textContent = data.message;
            message.className = response.ok ? "success" : "error";

            if (response.ok) {
                registerForm.reset();

                setTimeout(function() {
                    window.location.href = "/login.html";
                }, 1500);
            }
        } catch (error) {
            message.textContent = "Something went wrong. Please try again.";
            message.className = "error";
        }
    });
}

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        try {
            const response = await fetch("/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            message.textContent = data.message;
            message.className = response.ok ? "success" : "error";

            if (response.ok) {
                window.location.href = "/";
            }
        } catch (error) {
            message.textContent = "Something went wrong. Please try again.";
            message.className = "error";
        }
    });
}