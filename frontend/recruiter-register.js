
const API_URL = "http://127.0.0.1:8000/api";

const registerForm = document.getElementById("recruiter-register-form");
const registerMessage = document.getElementById("register-message");
const registerButton = document.getElementById("register-button");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const recruiterData = {
        username: document.getElementById("username").value.trim(),
        first_name: document.getElementById("first-name").value.trim(),
        last_name: document.getElementById("last-name").value.trim(),
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value,
        phone: document.getElementById("phone").value.trim(),

        company_name: document.getElementById("company-name").value.trim(),
        company_location: document.getElementById("company-location").value.trim(),
        company_website: document.getElementById("company-website").value.trim(),
        company_cin: document.getElementById("company-cin").value.trim(),
        company_gstin: document.getElementById("company-gstin").value.trim()
    };

    registerButton.disabled = true;
    registerButton.textContent = "Creating Account...";
    registerMessage.textContent = "";

    try {
        const response = await fetch(`${API_URL}/recruiter/register/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(recruiterData)
        });

        const data = await response.json();

        if (!response.ok) {
            const errors = Object.entries(data)
                .map(([field, messages]) => {
                    return `${field}: ${
                        Array.isArray(messages) ? messages.join(", ") : messages
                    }`;
                })
                .join("\n");

            throw new Error(errors || "Registration failed.");
        }

        registerMessage.textContent =
            "Registration successful! Your company verification is pending.";

        registerMessage.style.color = "green";
        registerForm.reset();

    } catch (error) {
        registerMessage.textContent = error.message;
        registerMessage.style.color = "red";

    } finally {
        registerButton.disabled = false;
        registerButton.textContent = "Create Recruiter Account";
    }
});
