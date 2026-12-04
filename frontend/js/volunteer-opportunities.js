(() => {
    "use strict";

    // ==========================================
    // Elements
    // ==========================================

    const elements = {
        list: document.querySelector(".opps-list"),
        count: document.querySelector(".results-count"),

        search: document.querySelector("#filterSearch"),
        category: document.querySelector("#filterCategory"),
        location: document.querySelector("#filterLocation"),
        skill: document.querySelector("#filterSkill"),
        availability: document.querySelector("#filterAvailability"),

        filters: document.querySelector("#opportunityFilters")
    };

    let opportunities = [];

    // ==========================================
    // Helpers
    // ==========================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function normalize(value) {
        return String(value ?? "").trim().toLowerCase();
    }

    function getCategoryClass(category) {
        const normalized = normalize(category);

        if (normalized.includes("education")) return "education";
        if (normalized.includes("health")) return "health";

        return "community";
    }

    function getResponseData(response) {
        if (Array.isArray(response)) {
            return response;
        }

        if (Array.isArray(response?.data)) {
            return response.data;
        }

        if (Array.isArray(response?.data?.data)) {
            return response.data.data;
        }

        return [];
    }

    function formatDate(date) {
        if (!date) return "Date not specified";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) {
            return "Date not specified";
        }

        return parsed.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function getSpotsLeft(opportunity) {
        if (opportunity.spotsLeft !== undefined) {
            return Number(opportunity.spotsLeft);
        }

        return Math.max(
            0,
            Number(opportunity.spotsTotal || 0) -
            Number(opportunity.spotsTaken || 0)
        );
    }

    // ==========================================
    // API
    // ==========================================

    async function loadOpportunities() {
        if (!elements.list) {
            console.error("Volunteer opportunities container not found.");
            return;
        }

        elements.list.innerHTML = `
            <p class="loading-message">Loading opportunities...</p>
        `;

        try {
            if (typeof window.apiFetch !== "function") {
                throw new Error("Shared API helper is not available.");
            }

            const response = await window.apiFetch(
                "/volunteers/opportunities?limit=100"
            );

            if (!response || response.success === false) {
                throw new Error(
                    response?.message || "Failed to load opportunities."
                );
            }

            opportunities = getResponseData(response);

            updateOptionalFilters();
            renderOpportunities();

        } catch (error) {
            console.error("Loading volunteer opportunities failed:", error);

            elements.list.innerHTML = `
                <p class="error-message">
                    Unable to load volunteer opportunities.
                    Please try again later.
                </p>
            `;

            updateCount(0);
        }
    }

    // ==========================================
    // Optional Filters
    // ==========================================

    function updateOptionalFilters() {
        if (!elements.skill || !elements.availability) return;

        const hasSkills = opportunities.some(opportunity =>
            Array.isArray(opportunity.skills) ||
            typeof opportunity.skills === "string"
        );

        const hasAvailability = opportunities.some(opportunity =>
            Boolean(opportunity.availability)
        );

        // The current backend schema does not store these fields.
        // Keep the filters available only if the API provides them.

        elements.skill.disabled = !hasSkills;
        elements.availability.disabled = !hasAvailability;

        elements.skill.title = hasSkills
            ? ""
            : "Skills filtering is not available yet.";

        elements.availability.title = hasAvailability
            ? ""
            : "Availability filtering is not available yet.";

        if (!hasSkills) {
            elements.skill.value = "";
        }

        if (!hasAvailability) {
            elements.availability.value = "";
        }
    }

    // ==========================================
    // Filtering
    // ==========================================

    function getFilteredOpportunities() {
        const search = normalize(elements.search?.value);
        const category = normalize(elements.category?.value);
        const location = normalize(elements.location?.value);
        const skill = normalize(elements.skill?.value);
        const availability = normalize(elements.availability?.value);

        return opportunities.filter(opportunity => {
            const matchesSearch =
                !search ||
                normalize(opportunity.title).includes(search) ||
                normalize(opportunity.description).includes(search);

            const matchesCategory =
                !category ||
                normalize(opportunity.category).includes(category);

            const matchesLocation =
                !location ||
                normalize(opportunity.location).includes(
                    location.replace(", egypt", "")
                );

            const opportunitySkills = Array.isArray(opportunity.skills)
                ? opportunity.skills.map(normalize)
                : normalize(opportunity.skills)
                    .split(",")
                    .map(value => value.trim());

            const matchesSkill =
                !skill ||
                opportunitySkills.includes(skill);

            const matchesAvailability =
                !availability ||
                normalize(opportunity.availability) === availability;

            return (
                matchesSearch &&
                matchesCategory &&
                matchesLocation &&
                matchesSkill &&
                matchesAvailability
            );
        });
    }

    // ==========================================
    // Icons
    // ==========================================

    const icons = {
        location: `
            <svg aria-hidden="true" fill="none" stroke="currentColor"
                stroke-width="2" viewBox="0 0 24 24">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
            </svg>
        `,

        calendar: `
            <svg aria-hidden="true" fill="none" stroke="currentColor"
                stroke-width="2" viewBox="0 0 24 24">
                <rect height="18" rx="2" width="18" x="3" y="4"></rect>
                <line x1="16" x2="16" y1="2" y2="6"></line>
                <line x1="8" x2="8" y1="2" y2="6"></line>
                <line x1="3" x2="21" y1="10" y2="10"></line>
            </svg>
        `,

        people: `
            <svg aria-hidden="true" fill="none" stroke="currentColor"
                stroke-width="2" viewBox="0 0 24 24">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
        `
    };

    // ==========================================
    // Card Rendering
    // ==========================================

    function createOpportunityCard(opportunity) {
        const id = encodeURIComponent(opportunity.id);

        const title = escapeHTML(opportunity.title);
        const category = escapeHTML(opportunity.category || "Community");
        const location = escapeHTML(
            opportunity.location || "Location not specified"
        );

        const categoryClass = getCategoryClass(opportunity.category);

        const spotsLeft = getSpotsLeft(opportunity);

        const isFull =
            opportunity.isFull === true ||
            spotsLeft <= 0;

        const isClosed = opportunity.status !== "open";

        let buttonText = "Apply";
        let buttonClass = "";
        let buttonElement = "a";

        if (isFull) {
            buttonText = "Full";
            buttonClass = "is-disabled";
            buttonElement = "span";
        } else if (isClosed) {
            buttonText = "Closed";
            buttonClass = "is-disabled";
            buttonElement = "span";
        }

        const detailsUrl = `volunteer-details.html?id=${id}`;

        return `
            <article class="opp-card">

                <div class="opp-thumb thumb-${categoryClass}">
                    ${icons.people}
                </div>

                <div class="opp-body">

                    <h3 class="opp-title">
                        <a href="${detailsUrl}">
                            ${title}
                        </a>
                    </h3>

                    <span class="opp-badge badge-${categoryClass}">
                        ${category}
                    </span>

                    <ul class="opp-meta">

                        <li>
                            ${icons.location}
                            ${location}
                        </li>

                        <li>
                            ${icons.calendar}
                            ${formatDate(opportunity.startDate)}
                        </li>

                    </ul>

                </div>

                <${buttonElement}
                    class="btn-apply ${buttonClass}"
                    ${buttonElement === "a"
                        ? `href="${detailsUrl}"`
                        : 'aria-disabled="true"'}
                >
                    ${buttonText}
                </${buttonElement}>

            </article>
        `;
    }

    // ==========================================
    // Rendering
    // ==========================================

    function updateCount(count) {
        if (!elements.count) return;

        elements.count.textContent =
            `${count} ${count === 1 ? "opportunity" : "opportunities"}`;
    }

    function renderOpportunities() {
        if (!elements.list) return;

        const filtered = getFilteredOpportunities();

        updateCount(filtered.length);

        if (filtered.length === 0) {
            elements.list.innerHTML = `
                <p class="empty-message">
                    No opportunities match these filters.
                </p>
            `;

            return;
        }

        elements.list.innerHTML = filtered
            .map(createOpportunityCard)
            .join("");
    }

    // ==========================================
    // Events
    // ==========================================

    function setupFilters() {
        const filterElements = [
            elements.search,
            elements.category,
            elements.location,
            elements.skill,
            elements.availability
        ];

        filterElements.forEach(element => {
            if (!element) return;

            element.addEventListener("input", renderOpportunities);
            element.addEventListener("change", renderOpportunities);
        });

        if (elements.filters) {
            elements.filters.addEventListener("reset", () => {
                setTimeout(renderOpportunities, 0);
            });
        }
    }

    // ==========================================
    // Initialization
    // ==========================================

    function init() {
        if (!elements.list) {
            console.error("Opportunities list was not found.");
            return;
        }

        setupFilters();
        loadOpportunities();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();