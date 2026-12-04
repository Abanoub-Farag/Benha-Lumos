/**
 * Lumos - User Profile
 * Loads and updates the logged-in user's profile using the API.
 */

(() => {
    "use strict";

    const API = window.apiFetch;
    const auth = window.auth;

    const $ = (id) => document.getElementById(id);

    const setText = (id, value) => {
        const element = $(id);
        if (element) element.textContent = value ?? "—";
    };

    const showMessage = (message, type = "success") => {
        const element = $("profileMessage");
        if (!element) return;

        element.textContent = message;
        element.className = `alert alert-${type}`;
        element.hidden = false;
    };

    const hideMessage = () => {
        const element = $("profileMessage");
        if (element) element.hidden = true;
    };

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    };

    const formatAmount = (amount) =>
        `${Number(amount || 0).toLocaleString("en-US")} EGP`;

    function renderProfile(data) {
        // The API returns the profile fields at the top level, not nested under "user".
        const user = data.user || data || {};
        const stats = data.stats || {};

        const fullName = user.name || "User";
        const initials = fullName
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase();

        setText("profileName", fullName);
        setText("profileAvatar", initials);

        const badge = $("profileBadge");
        if (badge) {
            const role = user.role || "user";
            const icon = badge.querySelector("i");
            if (icon) {
                badge.textContent = "";
                badge.appendChild(icon);
                badge.append(` ${role.charAt(0).toUpperCase()}${role.slice(1)}`);
            } else {
                badge.textContent = role;
            }
        }

        setText("profileLocation", user.region || "Location not specified");
        setText("profileJoined", `Member since ${formatDate(user.createdAt)}`);

        // Personal information
        setText("infoName", fullName);
        setText("infoEmail", user.email);
        setText("infoPhone", user.phone || "Not provided");
        setText("infoRegion", user.region || "Not provided");
        setText("infoRole", user.role);

        // Impact cards
        setText("impactCampaigns", stats.campaignsSupported ?? 0);
        setText("impactDonations", stats.donationsCount ?? 0);
        setText("impactVolunteering", stats.volunteerActivities ?? 0);
        setText("impactTotalAmount", formatAmount(stats.totalDonations));

        // Statistics
        setText("statsDonations", stats.donationsCount ?? 0);
        setText("statsRequests", stats.requestsSupported ?? 0);
        setText("statsVolunteer", stats.volunteerActivities ?? 0);
        setText("statsCampaigns", stats.campaignsSupported ?? 0);
        setText("statsTotalAmount", formatAmount(stats.totalDonations));

        // Edit form
        if ($("editName")) $("editName").value = user.name || "";
        if ($("editPhone")) $("editPhone").value = user.phone || "";
        if ($("editRegion")) $("editRegion").value = user.region || "";

        renderActivity(data.recentActivity || []);
        renderPreferences(data.preferences || {});
    }

    function renderActivity(activities) {
        const container = $("profileActivityList");
        if (!container) return;

        if (!activities.length) {
            container.innerHTML = `
                <div class="text-center py-4">
                    <p>No recent activity yet.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = activities.map((activity) => {
            const title = activity.title || activity.type || "Activity";
            const description = activity.description || activity.status || "";
            const date = formatDate(activity.createdAt || activity.date);

            return `
                <div class="activity-item">
                    <div class="activity-content">
                        <h6>${escapeHTML(title)}</h6>
                        <p>${escapeHTML(description)}</p>
                        <small>${escapeHTML(date)}</small>
                    </div>
                </div>
            `;
        }).join("");
    }

    function renderPreferences(preferences) {
        if ($("switchEmail")) {
            $("switchEmail").checked = preferences.emailNotifications ?? true;
        }

        if ($("switchReminders")) {
            $("switchReminders").checked = preferences.campaignReminders ?? true;
        }

        if ($("switchPublic")) {
            $("switchPublic").checked = preferences.isPublic ?? false;
        }
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    async function loadProfile() {
        try {
            if (!API) throw new Error("API helper is not loaded.");

            const data = await API("/profile/me");
            renderProfile(data);
        } catch (error) {
            console.error("Profile loading error:", error);
            showMessage(error.message || "Could not load your profile.", "danger");
        }
    }

    async function saveProfile(event) {
        event.preventDefault();
        hideMessage();

        const body = {
            name: $("editName")?.value.trim() || "",
            phone: $("editPhone")?.value.trim() || "",
            region: $("editRegion")?.value.trim() || ""
        };

        try {
            const updatedUser = await API("/profile/me", {
                method: "PUT",
                body
            });

            setText("profileName", updatedUser.name);
            setText("infoName", updatedUser.name);
            setText("infoEmail", updatedUser.email || "—");
            setText("infoPhone", updatedUser.phone || "Not provided");
            setText("infoRegion", updatedUser.region || "Not provided");
            setText("profileLocation", updatedUser.region || "Location not specified");

            showMessage("Profile updated successfully.");
        } catch (error) {
            console.error("Profile update error:", error);
            showMessage(error.message || "Could not update your profile.", "danger");
        }
    }

    async function savePreferences(event) {
        event.preventDefault();
        hideMessage();

        const body = {
            emailNotifications: $("switchEmail")?.checked ?? true,
            campaignReminders: $("switchReminders")?.checked ?? true,
            isPublic: $("switchPublic")?.checked ?? false
        };

        try {
            await API("/profile/me/preferences", {
                method: "PUT",
                body
            });

            showMessage("Notification preferences saved successfully.");
        } catch (error) {
            console.error("Preferences update error:", error);
            showMessage(error.message || "Could not save preferences.", "danger");
        }
    }

    function setupTabs() {
        document.querySelectorAll(".top-nav a[data-bs-toggle='tab']").forEach((link) => {
            link.addEventListener("shown.bs.tab", () => {
                document.querySelectorAll(".top-nav a").forEach((item) => {
                    item.classList.toggle("active", item === link);
                });
            });
        });
    }

    function setupSearch() {
        const search = $("profileSearch");
        if (!search) return;

        search.addEventListener("input", () => {
            const query = search.value.trim().toLowerCase();

            document.querySelectorAll(".info-row, .impact-box").forEach((item) => {
                item.hidden = !item.textContent.toLowerCase().includes(query);
            });
        });
    }

    function setupEvents() {
        $("profileForm")?.addEventListener("submit", saveProfile);
        $("preferencesForm")?.addEventListener("submit", savePreferences);

        $("profileLogout")?.addEventListener("click", async (event) => {
            event.preventDefault();

            if (auth?.logout) {
                await auth.logout();
            } else {
                window.location.href = "/html/public%20pages/lumos-login.html";
            }
        });

        setupTabs();
        setupSearch();
    }

    document.addEventListener("DOMContentLoaded", async () => {
        if (auth?.requireAuth) {
            auth.requireAuth();
        }

        setupEvents();
        await loadProfile();
    });
})();