
const API = "http://127.0.0.1:8000/api";

let accessToken = localStorage.getItem("access");
let jobs = [];
let applications = [];
let companies = [];
let currentApplicantJobId = null;
let applicantSearch = "";
let applicantStatusFilter = "all";

const headers = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`
});
async function loadCompanies() {
    companies = await apiRequest("/company/");

    const companySelect = document.getElementById("job-company");
    companySelect.innerHTML = '<option value="">Select Company</option>';

    companies.forEach(company => {
        const option = document.createElement("option");
        option.value = company.id;
        option.textContent = company.name;
        companySelect.appendChild(option);
    });

    const statusElement = document.getElementById(
        "company-verification-status"
    );

    if (companies.length === 0) {
        statusElement.textContent = "No company registered.";
        document.getElementById("save-job-button").disabled = true;
        return;
    }

    const status = companies[0].verification_status;

    const messages = {
        pending: "Your company verification is pending. You cannot post jobs yet.",
        verified: "Your company is verified. You can post jobs.",
        rejected: "Your company verification was rejected. Contact the administrator."
    };

    statusElement.textContent =
        messages[status] || "Company verification status unavailable.";

    statusElement.className = `verification-${status}`;
    document.getElementById("save-job-button").disabled =
        status !== "verified";
}

async function apiRequest(url, options = {}) {
    const response = await fetch(`${API}${url}`, {
        ...options,
        headers: {
            ...headers(),
            ...options.headers
        }
    });

    const data = response.status === 204
        ? null
        : await response.json();

    if (!response.ok) {
        throw new Error(JSON.stringify(data));
    }

    return data;
}

// LOGIN
document.getElementById("login-button").addEventListener("click", login);


async function login() {
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const message = document.getElementById("login-message");

    try {
        const response = await fetch(`${API}/token/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const rawData = await response.text();

        if (!rawData) {
            throw new Error(
                `Empty response from server. Status: ${response.status}`
            );
        }

        let data;

        try {
            data = JSON.parse(rawData);
        } catch {
            throw new Error("Server returned invalid JSON.");
        }

        if (!response.ok) {
            throw new Error(
                data.detail || "Invalid username or password."
            );
        }

        accessToken = data.access;

        localStorage.setItem("access", data.access);
        localStorage.setItem("refresh", data.refresh);

        await loadDashboard();

    } catch (error) {
        message.textContent = error.message;
        console.error("Login error:", error);
    }
}

// LOAD DASHBOARD
async function loadDashboard() {
    try {
        jobs = await apiRequest("/job/");
        applications = await apiRequest("/application/");
        await loadCompanies();

        document.getElementById("login-section").hidden = true;
        document.getElementById("dashboard-content").hidden = false;

        document.getElementById("recruiter-name").textContent =
            "Recruiter";

        updateStatistics();
        displayJobs();
        displayRecentJobs();

    } catch (error) {
        localStorage.removeItem("access");
        accessToken = null;

        document.getElementById("login-section").hidden = false;
        document.getElementById("dashboard-content").hidden = true;

        document.getElementById("login-message").textContent =
            "Unable to load recruiter dashboard. Please log in again.";
    }
}

// STATISTICS
function updateStatistics() {
    document.getElementById("total-jobs").textContent = jobs.length;

    document.getElementById("total-applicants").textContent =
        applications.length;

    document.getElementById("total-pending").textContent =
        applications.filter(app => app.status === "applied").length;

    document.getElementById("total-shortlisted").textContent =
        applications.filter(app => app.status === "shortlisted").length;

    document.getElementById("total-selected").textContent =
        applications.filter(app => app.status === "selected").length;

    document.getElementById("total-rejected").textContent =
        applications.filter(app => app.status === "rejected").length;
}

// DISPLAY JOBS
function displayJobs() {
    const container = document.getElementById("jobs-container");
    container.innerHTML = "";

    if (!jobs.length) {
        container.textContent = "No jobs posted yet.";
        return;
    }

    jobs.forEach(job => {
        const card = document.createElement("div");
        card.className = "job-card";

        const title = document.createElement("h3");
        title.textContent = job.title;

        const description = document.createElement("p");
        description.textContent = job.description;

        const location = document.createElement("p");
        location.textContent = `Location: ${job.location || "Not specified"}`;

        const applicants = document.createElement("p");
        applicants.textContent =
            `Applicants: ${applications.filter(app => app.job?.id === job.id).length}`;

        const viewButton = document.createElement("button");
        viewButton.textContent = "View Applicants";
        viewButton.addEventListener("click", () => displayApplicants(job.id));

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editJob(job));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteJob(job.id));

        card.append(title, description, location, applicants,
            viewButton, editButton, deleteButton);

        container.appendChild(card);
    });
}

function displayRecentJobs() {
    const container = document.getElementById("recent-jobs");
    container.innerHTML = "";

    jobs.slice(0, 5).forEach(job => {
        const item = document.createElement("p");
        item.textContent = job.title;
        container.appendChild(item);
    });
}

// DISPLAY APPLICANTS
function displayApplicants(jobId) {


    currentApplicantJobId = jobId;

    const searchInput = document.getElementById("applicant-search");
    const statusFilter = document.getElementById("applicant-status-filter");

    applicantSearch = searchInput?.value.toLowerCase() || "";
    applicantStatusFilter = statusFilter?.value || "all";

    const container = document.getElementById("applicants-container");

    const jobApplications = applications.filter(app => {
        const candidate = app.candidate || {};

        const name =
            `${candidate.first_name || ""} ${candidate.last_name || ""}`
                .toLowerCase();

        const email = (candidate.email || "").toLowerCase();

        const matchesSearch =
            name.includes(applicantSearch) ||
            email.includes(applicantSearch);

        const matchesStatus =
            applicantStatusFilter === "all" ||
            app.status === applicantStatusFilter;

        return app.job?.id === jobId &&
            matchesSearch &&
            matchesStatus;
    });

    if (jobApplications.length === 0) {
        container.innerHTML = "<p>No applicants found matching your search or filter.</p>";
        return;
    }

    container.innerHTML = "";

    jobApplications.forEach(app => {
        const candidate = app.candidate || {};
        const profile = candidate.candidate_profile || {};

        const fullName =
            `${candidate.first_name || ""} ${candidate.last_name || ""}`.trim()
            || candidate.username
            || "Candidate";

        const skills = profile.skills || [];

        const card = document.createElement("div");
        card.className = "applicant-card";

        card.innerHTML = `
            <div class="applicant-header">
                <div>
                    <h3>${fullName}</h3>
                    <p>${candidate.email || "Email not provided"}</p>
                </div>
                <span class="application-status status-${app.status}">
                    ${app.status}
                </span>
            </div>

            <div class="applicant-details">
                <p><strong>Phone:</strong> ${profile.phone || "Not provided"}</p>
                <p><strong>Location:</strong> ${profile.location || "Not provided"}</p>
                <p><strong>Experience:</strong> ${profile.experience ?? "Not provided"} years</p>
                <p><strong>Education:</strong> ${profile.education || "Not provided"}</p>
                <p><strong>Skills:</strong>
                    ${skills.length
                ? skills.map(skill => skill.name).join(", ")
                : "Not provided"}
                </p>
            </div>

            <div class="applicant-actions">
                <button onclick="updateApplicationStatus(${app.id}, 'shortlisted', ${jobId})">
                    Shortlist
                </button>

                <button onclick="updateApplicationStatus(${app.id}, 'rejected', ${jobId})">
                    Reject
                </button>

                <button onclick="updateApplicationStatus(${app.id}, 'selected', ${jobId})">
                    Select
                </button>
            </div>
        `;

        container.appendChild(card);
    });
}

// UPDATE APPLICATION STATUS

async function updateApplicationStatus(id, status, jobId) {
    try {
        await apiRequest(`/application/${id}/`, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });

        applications = await apiRequest("/application/");

        updateStatistics();
        displayApplicants(jobId);

        alert(`Application status updated to ${status}.`);

    } catch (error) {
        console.error("Status update error:", error);
        alert("Unable to update application status.");
    }
}

// POST / EDIT JOB
document.getElementById("job-form").addEventListener("submit", saveJob);

async function saveJob(event) {
    event.preventDefault();

    const id = document.getElementById("job-id").value;

    const jobData = {
        title: document.getElementById("job-title").value,
        description: document.getElementById("job-description").value,
        location: document.getElementById("job-location").value,
        company: Number(document.getElementById("job-company").value),
        experience_required:
            Number(document.getElementById("job-experience").value) || null,
        salary_range: document.getElementById("job-salary").value
    };

    try {
        await apiRequest(id ? `/job/${id}/` : "/job/", {
            method: id ? "PUT" : "POST",
            body: JSON.stringify(jobData)
        });

        document.getElementById("job-form").reset();
        document.getElementById("job-id").value = "";
        document.getElementById("save-job-button").textContent = "Post Job";
        document.getElementById("cancel-edit-button").hidden = true;

        document.getElementById("job-message").textContent =
            id ? "Job updated successfully." : "Job posted successfully.";

        await refreshDashboard();
        showSection("jobs-section");

    } catch (error) {
        document.getElementById("job-message").textContent =
            "Unable to save job. Check the company ID and entered details.";
    }
}

// EDIT JOB
function editJob(job) {
    document.getElementById("job-id").value = job.id;
    document.getElementById("job-title").value = job.title;
    document.getElementById("job-description").value = job.description;
    document.getElementById("job-location").value = job.location || "";
    document.getElementById("job-company").value = job.company;
    document.getElementById("job-experience").value =
        job.experience_required ?? "";
    document.getElementById("job-salary").value = job.salary_range || "";

    document.getElementById("save-job-button").textContent = "Update Job";
    document.getElementById("cancel-edit-button").hidden = false;

    showSection("post-job-section");
}

document.getElementById("cancel-edit-button").addEventListener("click", () => {
    document.getElementById("job-form").reset();
    document.getElementById("job-id").value = "";
    document.getElementById("save-job-button").textContent = "Post Job";
    document.getElementById("cancel-edit-button").hidden = true;
});

// DELETE JOB
async function deleteJob(id) {
    if (!confirm("Are you sure you want to delete this job?")) return;

    try {
        await apiRequest(`/job/${id}/`, { method: "DELETE" });
        await refreshDashboard();
    } catch (error) {
        alert("Unable to delete job.");
    }
}

// REFRESH DATA
async function refreshDashboard() {
    jobs = await apiRequest("/job/");
    applications = await apiRequest("/application/");

    updateStatistics();
    displayJobs();
    displayRecentJobs();
}

// NAVIGATION
function showSection(sectionId) {
    document.querySelectorAll(".content-section").forEach(section => {
        section.hidden = section.id !== sectionId;
    });

    document.querySelectorAll(".nav-button").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.section === sectionId
        );
    });
}

document.querySelectorAll(".nav-button").forEach(button => {
    button.addEventListener("click", () => {
        showSection(button.dataset.section);
    });
});

// LOGOUT
document.getElementById("logout-button").addEventListener("click", () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    accessToken = null;
    location.reload();
});

// RESTORE SESSION
if (accessToken) {
    loadDashboard();
}

// APPLICANTS SEARCH 
document.getElementById("applicant-search")
    ?.addEventListener("input", () => {
        if (currentApplicantJobId !== null) {
            displayApplicants(currentApplicantJobId);
        }
    });

document.getElementById("applicant-status-filter")
    ?.addEventListener("change", () => {
        if (currentApplicantJobId !== null) {
            displayApplicants(currentApplicantJobId);
        }
    });

