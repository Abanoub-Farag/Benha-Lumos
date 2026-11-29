document.addEventListener("DOMContentLoaded", () => {
    // ==========================================
    // DOM ELEMENTS
    // ==========================================

    const tableBody = document.getElementById("usersTableBody");
    const searchInput = document.getElementById("userSearch");

    const totalUsersElement = document.getElementById("totalUsers");
    const activeUsersElement = document.getElementById("activeUsers");
    const adminUsersElement = document.getElementById("adminUsers");
    const usersCountElement = document.getElementById("usersCount");

    const filterButtons = document.querySelectorAll(".user-filter");

    // Stop if this script is loaded on another page.
    if (!tableBody || !searchInput) {
        return;
    }

    let allUsers = [];
    let currentFilter = "all";
    let isLoading = false;

    // ==========================================
    // HELPERS
    // ==========================================

    function showMessage(message) {
        tableBody.innerHTML = "";

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.className = "users-message";
        cell.textContent = message;

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    function getUserRole(user) {
        return String(user.role || "user").toLowerCase();
    }

    function getUserName(user) {
        return user.name || "Unknown User";
    }

    function getUserEmail(user) {
        return user.email || "No email";
    }

    function getUserDate(user) {
        if (!user.createdAt) {
            return "—";
        }

        const date = new Date(user.createdAt);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleDateString();
    }

    function isUserActive(user) {
        return user.isActive === true;
    }

    // apiFetch in this project normally returns parsed JSON.
    // This helper also supports a standard Fetch Response.
    async function normalizeResponse(response) {
        if (response && typeof response.json === "function") {
            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Request failed."
                );
            }

            return data;
        }

        if (!response || typeof response !== "object") {
            throw new Error("Invalid server response.");
        }

        if (response.success === false) {
            throw new Error(
                response.message || "Request failed."
            );
        }

        return response;
    }

    async function sendRequest(endpoint, method = "GET", body) {
        if (typeof window.apiFetch !== "function") {
            throw new Error("API helper is not available.");
        }

        const options = {
            method,
            headers: {
                "Content-Type": "application/json"
            }
        };

        if (body !== undefined) {
            options.body = JSON.stringify(body);
        }

        const response = await window.apiFetch(
            endpoint,
            options
        );

        return normalizeResponse(response);
    }

    // ==========================================
    // STATISTICS
    // ==========================================

    function updateStatistics() {
        if (totalUsersElement) {
            totalUsersElement.textContent = allUsers.length;
        }

        if (activeUsersElement) {
            activeUsersElement.textContent = allUsers.filter(
                isUserActive
            ).length;
        }

        if (adminUsersElement) {
            adminUsersElement.textContent = allUsers.filter(
                user => getUserRole(user) === "admin"
            ).length;
        }
    }

    // ==========================================
    // USER ROLE
    // ==========================================

    async function changeUserRole(user, button) {
        const currentRole = getUserRole(user);

        const newRole =
            currentRole === "admin" ? "user" : "admin";

        const confirmed = confirm(
            `Are you sure you want to change ${getUserName(user)}'s role to ${newRole}?`
        );

        if (!confirmed) {
            return;
        }

        button.disabled = true;

        try {
            await sendRequest(
                `/users/${user.id}/role`,
                "PATCH",
                {
                    role: newRole
                }
            );

            await loadUsers();

            alert("User role updated successfully.");

        } catch (error) {
            console.error("Failed to update user role:", error);

            alert(
                error.message || "Could not update user role."
            );

            button.disabled = false;
        }
    }

    // ==========================================
    // USER STATUS
    // ==========================================

    async function toggleUserStatus(user, button) {
        const newStatus = !isUserActive(user);

        const action = newStatus
            ? "activate"
            : "deactivate";

        const confirmed = confirm(
            `Are you sure you want to ${action} ${getUserName(user)}'s account?`
        );

        if (!confirmed) {
            return;
        }

        button.disabled = true;

        try {
            await sendRequest(
                `/users/${user.id}/status`,
                "PATCH",
                {
                    isActive: newStatus
                }
            );

            await loadUsers();

            alert(
                newStatus
                    ? "User activated successfully."
                    : "User deactivated successfully."
            );

        } catch (error) {
            console.error("Failed to update user status:", error);

            alert(
                error.message || "Could not update user status."
            );

            button.disabled = false;
        }
    }

    // ==========================================
    // CREATE USER CELL
    // ==========================================

    function createUserCell(user) {
        const cell = document.createElement("td");

        const userInfo = document.createElement("div");
        userInfo.className = "user-info";

        const avatar = document.createElement("div");
        avatar.className = "user-avatar";

        avatar.textContent = getUserName(user)
            .charAt(0)
            .toUpperCase();

        const name = document.createElement("span");
        name.className = "user-name";
        name.textContent = getUserName(user);

        userInfo.append(avatar, name);
        cell.appendChild(userInfo);

        return cell;
    }

    // ==========================================
    // RENDER USERS
    // ==========================================

    function renderUsers(users) {
        tableBody.innerHTML = "";

        if (!users.length) {
            showMessage("No users found.");

            if (usersCountElement) {
                usersCountElement.textContent = "0 users";
            }

            return;
        }

        users.forEach(user => {
            const row = document.createElement("tr");

            const role = getUserRole(user);
            const active = isUserActive(user);

            // USER
            row.appendChild(createUserCell(user));

            // EMAIL
            const emailCell = document.createElement("td");
            emailCell.textContent = getUserEmail(user);

            row.appendChild(emailCell);

            // ROLE
            const roleCell = document.createElement("td");

            const roleBadge = document.createElement("span");

            roleBadge.className =
                `user-role ${role === "admin" ? "admin" : ""}`;

            roleBadge.textContent =
                role === "admin" ? "Admin" : "User";

            roleCell.appendChild(roleBadge);
            row.appendChild(roleCell);

            // JOINED DATE
            const dateCell = document.createElement("td");
            dateCell.textContent = getUserDate(user);

            row.appendChild(dateCell);

            // STATUS
            const statusCell = document.createElement("td");

            const statusBadge = document.createElement("span");

            statusBadge.className =
                `user-status ${active ? "active" : "inactive"}`;

            statusBadge.textContent =
                active ? "Active" : "Inactive";

            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);

            // ACTIONS
            const actionsCell = document.createElement("td");

            actionsCell.className = "user-actions";

            const roleButton = document.createElement("button");

            roleButton.type = "button";
            roleButton.className =
                "user-action-btn role-btn";

            roleButton.textContent =
                role === "admin"
                    ? "Make User"
                    : "Make Admin";

            roleButton.addEventListener("click", () => {
                changeUserRole(user, roleButton);
            });

            const statusButton = document.createElement("button");

            statusButton.type = "button";

            statusButton.className =
                `user-action-btn ${
                    active
                        ? "deactivate-btn"
                        : "activate-btn"
                }`;

            statusButton.textContent =
                active ? "Deactivate" : "Activate";

            statusButton.addEventListener("click", () => {
                toggleUserStatus(user, statusButton);
            });

            actionsCell.append(roleButton, statusButton);

            row.appendChild(actionsCell);

            tableBody.appendChild(row);
        });

        if (usersCountElement) {
            usersCountElement.textContent =
                `${users.length} of ${allUsers.length} users`;
        }
    }

    // ==========================================
    // SEARCH & FILTERS
    // ==========================================

    function applyFilters() {
        const searchTerm = searchInput.value
            .trim()
            .toLowerCase();

        let filteredUsers = [...allUsers];

        if (currentFilter !== "all") {
            filteredUsers = filteredUsers.filter(
                user => getUserRole(user) === currentFilter
            );
        }

        if (searchTerm) {
            filteredUsers = filteredUsers.filter(user => {
                const name = getUserName(user).toLowerCase();
                const email = getUserEmail(user).toLowerCase();

                return (
                    name.includes(searchTerm) ||
                    email.includes(searchTerm)
                );
            });
        }

        renderUsers(filteredUsers);
    }

    // ==========================================
    // LOAD USERS
    // ==========================================

    async function loadUsers() {
        if (isLoading) {
            return;
        }

        isLoading = true;

        showMessage("Loading users...");

        try {
            const response = await sendRequest(
                "/users",
                "GET"
            );

            const users = response.data;

            if (!Array.isArray(users)) {
                throw new Error(
                    "Invalid users response."
                );
            }

            allUsers = users;

            updateStatistics();
            applyFilters();

        } catch (error) {
            console.error("Failed to load users:", error);

            if (totalUsersElement) {
                totalUsersElement.textContent = "--";
            }

            if (activeUsersElement) {
                activeUsersElement.textContent = "--";
            }

            if (adminUsersElement) {
                adminUsersElement.textContent = "--";
            }

            if (usersCountElement) {
                usersCountElement.textContent =
                    "Unable to load users";
            }

            showMessage(
                error.message ||
                "Could not load users. Please try again."
            );

        } finally {
            isLoading = false;
        }
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    searchInput.addEventListener(
        "input",
        applyFilters
    );

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            filterButtons.forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            currentFilter =
                button.dataset.filter || "all";

            applyFilters();
        });
    });

    // ==========================================
    // INITIALIZE
    // ==========================================

    loadUsers();
});