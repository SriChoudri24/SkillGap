
const API_BASE = "http://127.0.0.1:8000/api";

// ELEMENTS
const message = document.getElementById("message");
const response = document.getElementById("response");
const sendButton = document.getElementById("send-button");
const loadSpinner = document.getElementById("loading");

const username = document.getElementById("username");
const password = document.getElementById("password");
const loginButton = document.getElementById("login-button");
const loginMessage = document.getElementById("login-message");

const fetchJobsButton = document.getElementById("fetch-jobs-button");
const jobsList = document.getElementById("jobs-list");
const applicationsContainer = document.getElementById("applications-container");
const logoutButton = document.getElementById("logout-button");
const profileForm = document.getElementById("profile-form");


// COMMON API ERROR HANDLER

async function getResponseData(response) {
    const text = await response.text();

    if (!text) return {};

    try {
        return JSON.parse(text);
    } catch {
        return {};
    }
}

function getErrorMessage(data, fallback) {
    if (data.detail) return data.detail;

    const errors = Object.values(data)
        .flat()
        .filter(value => typeof value === "string");

    return errors.join(" ") || fallback;
}


// JWT REFRESH

async function refreshToken() {
    const refresh = localStorage.getItem("refresh");

    if (!refresh) {
        throw new Error("Please login again.");
    }

    const response = await fetch(`${API_BASE}/token/refresh/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ refresh })
    });

    const data = await getResponseData(response);

    if (!response.ok) {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");

        throw new Error("Session expired. Please login again.");
    }

    localStorage.setItem("access", data.access);

    return data.access;
}


// AUTHENTICATED REQUEST

async function authenticatedRequest(url, options = {}) {
    let token = localStorage.getItem("access");

    if (!token) {
        throw new Error("Please login first.");
    }

    const sendRequest = accessToken => fetch(`${API_BASE}${url}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
            "Authorization": `Bearer ${accessToken}`
        }
    });

    let response = await sendRequest(token);

    if (response.status === 401) {
        token = await refreshToken();
        response = await sendRequest(token);
    }

    const data = await getResponseData(response);

    if (!response.ok) {
        throw new Error(getErrorMessage(data, "Request failed."));
    }

    return data;
}


// LOGIN

loginButton.addEventListener("click", login);

async function login() {
    const user = username.value.trim();
    const pass = password.value;

    if (!user || !pass.trim()) {
        loginMessage.textContent =
            "Please enter username and password.";
        return;
    }

    loginButton.disabled = true;
    loginMessage.textContent = "Logging in...";

    try {
        const response = await fetch(`${API_BASE}/token/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: user,
                password: pass
            })
        });

        const data = await getResponseData(response);

        if (!response.ok) {
            throw new Error("Invalid username or password.");
        }

        localStorage.setItem("access", data.access);
        localStorage.setItem("refresh", data.refresh);

        password.value = "";

        await loadCandidateDashboard();

        loginMessage.textContent = "Login successful!";

    } catch (error) {
        loginMessage.textContent = error.message;
    } finally {
        loginButton.disabled = false;
    }
}


// LOAD CANDIDATE DASHBOARD

async function loadCandidateDashboard() {
    try {
        await loadProfile();
        await displayJobs();
        await displayApplications();

        document.getElementById("login-section").hidden = true;

    } catch (error) {
        console.error("Dashboard loading error:", error);

        document.getElementById("login-section").hidden = false;
        loginMessage.textContent = error.message;
    }
}


// LOGOUT

logoutButton.addEventListener("click", () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");

    document.getElementById("login-section").hidden = false;

    loginMessage.textContent = "You have logged out.";

    applicationsContainer.innerHTML = "";

    profileForm.reset();

    jobsList.innerHTML = "";

    document.getElementById("profile-message").textContent = "";
});


// FETCH JOBS BUTTON

fetchJobsButton.addEventListener("click", displayJobs);


// GET JOBS (PUBLIC ACCESS)

async function getJobs() {
    loadSpinner.style.display = "block";

    try {
        const response = await fetch(`${API_BASE}/job/`);

        const data = await getResponseData(response);

        if (!response.ok) {
            throw new Error(
                getErrorMessage(data, "Failed to fetch jobs.")
            );
        }

        return Array.isArray(data) ? data : data.results || [];

    } finally {
        loadSpinner.style.display = "none";
    }
}


// DISPLAY JOBS

async function displayJobs() {
    jobsList.innerHTML = "Loading jobs...";

    try {
        const jobs = await getJobs();

        jobsList.innerHTML = "";

        if (jobs.length === 0) {
            jobsList.textContent = "No jobs available.";
            return;
        }

        jobs.forEach(job => {
            const jobCard = document.createElement("div");
            jobCard.className = "job-card";

            const title = document.createElement("h3");
            title.textContent = job.title;

            const company = document.createElement("p");
            company.textContent = `Company: ${job.company_name}`;

            const description = document.createElement("p");
            description.textContent = job.description;

            const location = document.createElement("p");
            location.textContent =
                `Location: ${job.location || "Not specified"}`;

            const salary = document.createElement("p");
            salary.textContent =
                `Salary: ${job.salary_range || "Not specified"}`;

            const experience = document.createElement("p");
            experience.textContent =
                `Experience: ${job.experience_required ?? "Not specified"} years`;

            const applyButton = document.createElement("button");
            applyButton.textContent = "Apply Now";

            applyButton.addEventListener("click", () => {
                const token = localStorage.getItem("access");

                if (!token) {
                    document.getElementById("login-section").hidden = false;

                    document.getElementById("login-section").scrollIntoView({
                        behavior: "smooth"
                    });

                    loginMessage.textContent =
                        "Please login to apply for this job.";

                    username.focus();

                    return;
                }

                applyJob(job.id);
            });

            jobCard.append(
                title,
                company,
                description,
                location,
                salary,
                experience,
                applyButton
            );

            jobsList.appendChild(jobCard);
        });

    } catch (error) {
        console.error("Display jobs error:", error);
        jobsList.textContent =
            error.message || "Unable to load jobs.";
    }
}


// APPLY FOR JOB

async function applyJob(jobId) {
    try {
        await authenticatedRequest("/application/", {
            method: "POST",
            body: JSON.stringify({
                job_id: jobId
            })
        });

        alert("Application submitted successfully!");

    } catch (error) {
        alert(error.message || "Unable to submit application.");
        console.error("Apply job error:", error);
    }
}


// MY APPLICATIONS BUTTON

document.getElementById("my-applications-button")
    .addEventListener("click", displayApplications);


// GET MY APPLICATIONS

async function getMyApplications() {
    const data = await authenticatedRequest("/application/");

    return Array.isArray(data) ? data : data.results || [];
}


// DISPLAY APPLICATIONS

async function displayApplications() {
    applicationsContainer.innerHTML = "Loading applications...";

    try {
        const applications = await getMyApplications();

        applicationsContainer.innerHTML = "";

        if (applications.length === 0) {
            applicationsContainer.textContent =
                "You haven't applied for any jobs yet.";
            return;
        }

        applications.forEach(application => {
            const card = document.createElement("div");
            card.className = "application-card";

            const title = document.createElement("h3");
            title.textContent = application.job?.title || "Job";

            const location = document.createElement("p");
            location.textContent =
                `Location: ${application.job?.location || "Not specified"}`;

            const salary = document.createElement("p");
            salary.textContent =
                `Salary: ${application.job?.salary_range || "Not specified"}`;

            const status = document.createElement("p");

            const statusLabels = {
                applied: "Applied",
                shortlisted: "Shortlisted",
                rejected: "Rejected",
                selected: "Selected"
            };

            status.textContent =
                `Status: ${statusLabels[application.status] || application.status}`;

            const appliedDate = document.createElement("p");
            appliedDate.textContent =
                `Applied At: ${application.applied_at
                    ? new Date(application.applied_at).toLocaleDateString()
                    : "Not available"
                }`;

            card.append(
                title,
                location,
                salary,
                status,
                appliedDate
            );

            applicationsContainer.appendChild(card);
        });

    } catch (error) {
        applicationsContainer.textContent =
            error.message || "Unable to load applications.";

        console.error("Applications error:", error);
    }
}


// AI CHAT

sendButton.addEventListener("click", sendChatMessage);

message.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        sendChatMessage();
    }
});

async function sendChatMessage() {
    const userInput = message.value.trim();

    if (!userInput) return;

    const userMessage = document.createElement("div");
    userMessage.className = "chat-message user-message";
    userMessage.textContent = userInput;

    response.appendChild(userMessage);

    message.value = "";

    loadSpinner.style.display = "block";
    sendButton.disabled = true;

    try {
        const response = await fetch(`${API_BASE}/chat/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                user_input: userInput
            })
        });

        const data = await getResponseData(response);

        if (!response.ok) {
            throw new Error(
                getErrorMessage(data, "AI request failed.")
            );
        }

        const aiMessage = document.createElement("div");
        aiMessage.className = "chat-message ai-message";
        aiMessage.textContent = data.response || "No response received.";

        responseElementAppend(aiMessage);

    } catch (error) {
        const errorMessage = document.createElement("div");
        errorMessage.className = "chat-message ai-message";
        errorMessage.textContent = error.message;

        responseElementAppend(errorMessage);

    } finally {
        loadSpinner.style.display = "none";
        sendButton.disabled = false;
        message.focus();
    }
}

function responseElementAppend(element) {
    response.appendChild(element);
}


// CANDIDATE PROFILE

async function loadProfile() {
    const profile = await authenticatedRequest("/candidate/profile/");
    const skillData = await authenticatedRequest("/skill/");

    const skills = Array.isArray(skillData)
        ? skillData
        : skillData.results || [];

    document.getElementById("profile-phone").value =
        profile.phone || "";

    document.getElementById("profile-location").value =
        profile.location || "";

    document.getElementById("profile-experience").value =
        profile.experience ?? "";

    document.getElementById("profile-education").value =
        profile.education || "";

    const skillSelect = document.getElementById("profile-skills");

    skillSelect.innerHTML = "";

    skills.forEach(skill => {
        const option = document.createElement("option");

        option.value = skill.id;
        option.textContent = skill.name;
        option.selected = (profile.skills || []).includes(skill.id);

        skillSelect.appendChild(option);
    });
}


// UPDATE PROFILE

profileForm.addEventListener("submit", async event => {
    event.preventDefault();

    const selectedSkills = Array.from(
        document.getElementById("profile-skills").selectedOptions
    ).map(option => Number(option.value));

    const profileData = {
        phone: document.getElementById("profile-phone").value,
        location: document.getElementById("profile-location").value,

        experience: document.getElementById("profile-experience").value
            ? Number(document.getElementById("profile-experience").value)
            : null,

        education: document.getElementById("profile-education").value,
        skills: selectedSkills
    };

    const profileMessage = document.getElementById("profile-message");

    try {
        await authenticatedRequest("/candidate/profile/", {
            method: "PATCH",
            body: JSON.stringify(profileData)
        });

        profileMessage.textContent =
            "Profile updated successfully.";

    } catch (error) {
        profileMessage.textContent = error.message;
    }
});


// SIDEBAR NAVIGATION

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});


// RESTORE LOGIN SESSION

if (localStorage.getItem("access")) {
    loadCandidateDashboard();
}


// INITIAL JOB LOADING

displayJobs();
