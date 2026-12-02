document.addEventListener("DOMContentLoaded", initVolunteerManagement);

const API = "/volunteers";
const $ = selector => document.querySelector(selector);
let opportunities = [], applications = [];

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
})[c]);

async function apiRequest(path, options = {}) {
    if (typeof window.apiFetch !== "function") throw new Error("API utility is not available.");

    const response = await window.apiFetch(`${API}${path}`, options);
    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success === false)
        throw new Error(result.message || "Something went wrong.");

    return result;
}

const formatDate = date => {
    if (!date || Number.isNaN(new Date(date).getTime())) return "—";
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit", month: "short", year: "numeric"
    });
};

const statusLabels = {
    open: "Open", paused: "Paused", closed: "Closed",
    pending: "Pending", accepted: "Accepted", rejected: "Rejected"
};

const statusClasses = {
    open: "status-open", paused: "status-review", closed: "status-closed",
    pending: "status-review", accepted: "status-accepted", rejected: "status-rejected"
};

const statusLabel = status => statusLabels[status] || status || "—";
const statusClass = status => statusClasses[status] || "";

function showMessage(message, type = "success") {
    const box = $("#opportunityFormMessage");
    if (!box) return;

    clearTimeout(box.hideMessageTimeout);
    box.textContent = message;
    box.className = "feedback-message mt-3";
    box.style.cssText = `display:block;color:${type === "error" ? "#dc3545" : "#198754"}`;

    box.hideMessageTimeout = setTimeout(() => {
        box.textContent = "";
        box.style.display = "none";
    }, 5000);
}

// Load Data
async function loadOpportunities() {
    const result = await apiRequest("/opportunities?limit=100");
    opportunities = Array.isArray(result.data) ? result.data : [];
    updateSummary();
    populateCategories();
    renderOpportunities();
}

async function loadApplications() {
    const result = await apiRequest("/applications");
    applications = Array.isArray(result.data) ? result.data : [];
    renderApplications();
}

async function loadVolunteerManagement() {
    const opportunityBody = $("#opportunitiesTableBody");
    const applicationBody = $("#applicantsTableBody");

    [opportunityBody, applicationBody].forEach((body, index) => {
        if (body) body.innerHTML = `
            <tr><td colspan="5" class="text-center py-4">
                Loading ${index ? "applications" : "opportunities"}...
            </td></tr>`;
    });

    try {
        await Promise.all([loadOpportunities(), loadApplications()]);
    } catch (error) {
        console.error("Volunteer management loading error:", error);

        [opportunityBody, applicationBody].forEach((body, index) => {
            if (body) body.innerHTML = `
                <tr><td colspan="5" class="text-center py-4">
                    Could not load ${index ? "applications" : "opportunities"}.
                </td></tr>`;
        });
    }
}

// Summary
function updateSummary() {
    const counts = {
        totalOpportunities: opportunities.length,
        openOpportunities: opportunities.filter(o => o.status === "open").length,
        pausedOpportunities: opportunities.filter(o => o.status === "paused").length,
        closedOpportunities: opportunities.filter(o => o.status === "closed").length
    };

    Object.entries(counts).forEach(([id, count]) => {
        const element = $(`#${id}`);
        if (element) element.textContent = count;
    });
}

// Category Filter
function populateCategories() {
    const select = $("#categoryFilter");
    if (!select) return;

    const selected = select.value;
    const categories = [...new Set(opportunities.map(o => o.category).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b));

    select.innerHTML = `<option value="all">All categories</option>` +
        categories.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");

    select.value = categories.some(c => c.toLowerCase() === selected.toLowerCase())
        ? selected : "all";
}

// Opportunity Actions
function getOpportunityActions(item) {
    const id = escapeHTML(item.id);
    const buttons = {
        open: [["pause", "Pause"], ["close", "Close"]],
        paused: [["reopen", "Reopen"], ["close", "Close"]],
        closed: [["reopen", "Reopen"]]
    };

    return (buttons[item.status] || []).map(([action, label]) => `
        <button class="text-action" type="button"
            data-action="${action}" data-id="${id}">${label}</button>
    `).join("") || "—";
}

// Render Opportunities
function renderOpportunities() {
    const tbody = $("#opportunitiesTableBody");
    const empty = $("#opportunitiesEmptyState");
    if (!tbody) return;

    const search = ($("#opportunitySearch")?.value || "").trim().toLowerCase();
    const category = $("#categoryFilter")?.value || "all";
    const status = $("#opportunityStatusFilter")?.value || "all";

    const filtered = opportunities.filter(item =>
        (item.title || "").toLowerCase().includes(search) &&
        (category === "all" || (item.category || "").toLowerCase() === category.toLowerCase()) &&
        (status === "all" || item.status === status)
    );

    if (empty) empty.hidden = filtered.length > 0;
    if (!filtered.length) {
        tbody.innerHTML = "";
        return;
    }

    tbody.innerHTML = filtered.map(item => `
        <tr>
            <td><div class="opportunity-cell">
                <strong>${escapeHTML(item.title)}</strong>
                <small>${escapeHTML(item.category)} · ${escapeHTML(item.opportunityType)}</small>
            </div></td>
            <td>${Number(item.applicationsCount || 0)}</td>
            <td>${formatDate(item.startDate)}</td>
            <td><span class="status-pill ${statusClass(item.status)}">
                ${escapeHTML(statusLabel(item.status))}
            </span></td>
            <td><div class="table-actions">${getOpportunityActions(item)}</div></td>
        </tr>
    `).join("");
}

// Update Opportunity Status
async function updateOpportunityStatus(id, status) {
    const action = { open: "reopen", paused: "pause", closed: "close" }[status];

    if (!confirm(`Are you sure you want to ${action} this opportunity?`)) return;

    try {
        await apiRequest(`/opportunities/${encodeURIComponent(id)}/status`, {
            method: "PATCH", body: { status }
        });
        await loadOpportunities();
    } catch (error) {
        console.error("Opportunity status update error:", error);
        alert(error.message || "Could not update opportunity status.");
    }
}

// Applications
function getApplicationActions(item) {
    const id = escapeHTML(item.id);
    const actions = {
        pending: [["accept", "Accept"], ["reject", "Reject"]],
        accepted: [["reject", "Reject"]],
        rejected: [["accept", "Accept"]]
    };

    return (actions[item.status] || []).map(([action, label]) => `
        <button class="action-pill ${action === "accept" ? "active-approved" : "active-rejected"}"
            type="button" data-application-action="${action}" data-id="${id}">
            ${label}
        </button>
    `).join("") || "—";
}

function renderApplications() {
    const tbody = $("#applicantsTableBody");
    const empty = $("#applicantsEmptyState");
    if (!tbody) return;

    if (empty) empty.hidden = applications.length > 0;
    if (!applications.length) {
        tbody.innerHTML = "";
        return;
    }

    tbody.innerHTML = applications.map(item => `
        <tr>
            <td><div class="opportunity-cell">
                <strong>${escapeHTML(item.applicant?.name || "Unknown applicant")}</strong>
                <small>${escapeHTML(item.applicant?.email || "—")}</small>
            </div></td>
            <td>${escapeHTML(item.opportunity?.title || "—")}</td>
            <td>${formatDate(item.appliedAt)}</td>
            <td><span class="status-pill ${statusClass(item.status)}">
                ${escapeHTML(statusLabel(item.status))}
            </span></td>
            <td><div class="applicant-actions">${getApplicationActions(item)}</div></td>
        </tr>
    `).join("");
}

// Update Application Status
async function updateApplicationStatus(id, status) {
    const action = status === "accepted" ? "accept" : "reject";
    if (!confirm(`Are you sure you want to ${action} this application?`)) return;

    try {
        await apiRequest(`/applications/${encodeURIComponent(id)}/status`, {
            method: "PATCH", body: { status }
        });
        await Promise.all([loadApplications(), loadOpportunities()]);
    } catch (error) {
        console.error("Application status update error:", error);
        alert(error.message || "Could not update application status.");
    }
}

// Create Opportunity
function initOpportunityForm() {
    const form = $("#opportunityForm");
    if (!form) return;

    const start = $("#opp-start"), end = $("#opp-end");
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString().split("T")[0];

    if (start) start.min = today;

    start?.addEventListener("change", () => {
        if (!end) return;
        end.min = start.value;
        if (end.value && end.value <= start.value) end.value = "";
    });

    form.addEventListener("reset", () => setTimeout(() => {
        if (end) end.min = start?.value || "";
    }, 0));

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const value = id => $(`#${id}`)?.value.trim() || "";
        const title = value("opp-title"), category = value("opp-category");
        const description = value("opp-description"), location = value("opp-location");
        const opportunityType = value("opp-type"), startDate = value("opp-start");
        const endDate = value("opp-end"), spotsTotal = Number(value("opp-capacity") || 10);
        const button = $("#saveOpportunityBtn");

        if (!title || !category || !description || !opportunityType || !startDate)
            return showMessage("Please complete all required fields.", "error");

        if (description.length < 10)
            return showMessage("Description must be at least 10 characters.", "error");

        if (endDate && endDate <= startDate)
            return showMessage("End date must be after start date.", "error");

        if (!Number.isInteger(spotsTotal) || spotsTotal < 1)
            return showMessage("Capacity must be at least 1.", "error");

        const payload = {
            title, category, description, location: location || null,
            opportunityType, startDate, endDate: endDate || null, spotsTotal
        };

        try {
            if (button) {
                button.disabled = true;
                button.textContent = "Saving...";
            }

            await apiRequest("/opportunities", { method: "POST", body: payload });
            form.reset();
            showMessage("Volunteer opportunity created successfully.");
            await loadOpportunities();
        } catch (error) {
            console.error("Create opportunity error:", error);
            showMessage(error.message || "Could not create opportunity.", "error");
        } finally {
            if (button) {
                button.disabled = false;
                button.innerHTML = `<i class="fa-regular fa-floppy-disk"></i> Save opportunity`;
            }
        }
    });
}

// Events
function initVolunteerManagement() {
    ["opportunitySearch", "categoryFilter", "opportunityStatusFilter"].forEach(id => {
        $(`#${id}`)?.addEventListener(id === "opportunitySearch" ? "input" : "change", renderOpportunities);
    });

    $("#opportunitiesTableBody")?.addEventListener("click", event => {
        const button = event.target.closest("[data-action]");
        const status = { pause: "paused", close: "closed", reopen: "open" }[button?.dataset.action];
        if (button && status) updateOpportunityStatus(button.dataset.id, status);
    });

    $("#applicantsTableBody")?.addEventListener("click", event => {
        const button = event.target.closest("[data-application-action]");
        if (button) updateApplicationStatus(
            button.dataset.id,
            button.dataset.applicationAction === "accept" ? "accepted" : "rejected"
        );
    });

    initOpportunityForm();
    loadVolunteerManagement();
}