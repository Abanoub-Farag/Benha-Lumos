document.addEventListener("DOMContentLoaded", () => {
    const requestsGrid = document.getElementById("myRequestsGrid");
    const searchInput = document.getElementById("myRequestsSearch");

    const totalCount = document.getElementById("myRequestsCount");
    const approvedCount = document.getElementById("approvedRequestsCount");
    const pendingCount = document.getElementById("pendingRequestsCount");

    const detailsModalElement = document.getElementById("requestDetailsModal");
    const editModalElement = document.getElementById("editRequestModal");
    const deleteModalElement = document.getElementById("deleteRequestModal");

    const editForm = document.getElementById("editRequestForm");
    const editError = document.getElementById("editRequestError");
    const deleteError = document.getElementById("deleteRequestError");

    const saveButton = document.getElementById("saveRequestButton");
    const confirmDeleteButton = document.getElementById("confirmDeleteButton");
    const detailsEditButton = document.getElementById("detailsEditButton");

    if (
        !requestsGrid ||
        !detailsModalElement ||
        !editModalElement ||
        !deleteModalElement ||
        !editForm
    ) {
        console.error("My Requests page elements are missing.");
        return;
    }

    if (typeof bootstrap === "undefined") {
        console.error("Bootstrap is not loaded.");
        return;
    }

    const detailsModal = bootstrap.Modal.getOrCreateInstance(detailsModalElement);
    const editModal = bootstrap.Modal.getOrCreateInstance(editModalElement);
    const deleteModal = bootstrap.Modal.getOrCreateInstance(deleteModalElement);

    let requests = [];
    let selectedRequestId = null;
    let requestToDelete = null;

    const terminalStatuses = ["completed", "rejected", "cancelled"];

    // ------------------------------------------
    // HELPERS
    // ------------------------------------------

    function escapeHTML(value = "") {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    async function apiRequest(url, options = {}) {
        if (typeof window.apiFetch !== "function") {
            throw new Error("API connection is not available. Please check api.js.");
        }

        const response = await window.apiFetch(url, options);

        const result = response && typeof response.json === "function"
            ? await response.json()
            : response;

        if (response && typeof response.ok === "boolean" && !response.ok) {
            throw new Error(result?.message || "Something went wrong.");
        }

        if (result?.success === false) {
            throw new Error(result.message || "Something went wrong.");
        }

        return result;
    }

    function getData(result) {
        return result?.data ?? result;
    }

    function getRequestObject(result) {
        const data = getData(result);

        if (data?.request) return data.request;
        if (data?.item) return data.item;

        return data;
    }

    function formatStatus(status = "") {
        const labels = {
            pending: "Pending Review",
            approved: "Approved",
            in_progress: "In Progress",
            completed: "Completed",
            rejected: "Rejected",
            cancelled: "Cancelled"
        };

        return labels[status] || status.replaceAll("_", " ");
    }

    function getStatusClass(status = "") {
        if (status === "approved" || status === "completed") {
            return "approved";
        }

        if (status === "pending") {
            return "pending";
        }

        return "";
    }

    function getStatusIcon(status = "") {
        if (status === "approved" || status === "completed") {
            return "fa-circle-check";
        }

        if (status === "pending") {
            return "fa-clock";
        }

        if (status === "rejected" || status === "cancelled") {
            return "fa-circle-xmark";
        }

        return "fa-hourglass-half";
    }

    function getCategoryIcon(category = "") {
        const value = category.toLowerCase();

        if (value.includes("education") || value.includes("school")) {
            return "fa-graduation-cap";
        }

        if (value.includes("food")) {
            return "fa-utensils";
        }

        if (value.includes("cloth")) {
            return "fa-shirt";
        }

        if (value.includes("medical") || value.includes("health")) {
            return "fa-heart-pulse";
        }

        if (value.includes("home") || value.includes("housing")) {
            return "fa-house";
        }

        return "fa-hand-holding-heart";
    }

    function formatDate(dateValue) {
        if (!dateValue) return "Not available";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    function showGridMessage(message, isError = false) {
        requestsGrid.innerHTML = `
            <div class="text-center py-5 w-100" style="grid-column: 1 / -1;">
                <i class="fa-solid ${isError
                ? "fa-triangle-exclamation text-danger"
                : "fa-inbox text-secondary"
            }" style="font-size: 32px;"></i>

                <p class="mt-3 ${isError ? "text-danger" : "text-secondary"
            }">
                    ${escapeHTML(message)}
                </p>
            </div>
        `;
    }

    function updateStats() {
        if (totalCount) {
            totalCount.textContent = requests.length;
        }

        if (approvedCount) {
            approvedCount.textContent = requests.filter(
                request => request.status === "approved"
            ).length;
        }

        if (pendingCount) {
            pendingCount.textContent = requests.filter(
                request => request.status === "pending"
            ).length;
        }
    }

    // ------------------------------------------
    // LOAD MY REQUESTS
    // ------------------------------------------

    async function loadMyRequests() {
        requestsGrid.innerHTML = `
            <div class="text-center py-5 w-100" style="grid-column: 1 / -1;">
                <div class="spinner-border text-success" role="status"></div>
                <p class="mt-3 text-secondary">Loading your requests...</p>
            </div>
        `;

        try {
            // This endpoint returns only the logged-in user's requests.
            const result = await apiRequest("/requests/mine?limit=50");
            const data = getData(result);

            requests = Array.isArray(data)
                ? data
                : Array.isArray(data?.items)
                    ? data.items
                    : Array.isArray(data?.requests)
                        ? data.requests
                        : [];

            updateStats();
            renderRequests();

        } catch (error) {
            console.error("Failed to load my requests:", error);

            updateStats();

            showGridMessage(
                error.message || "Could not load your requests.",
                true
            );
        }
    }

    // ------------------------------------------
    // RENDER REQUEST CARDS
    // ------------------------------------------

    function renderRequests() {
        if (!requests.length) {
            showGridMessage("You have not submitted any help requests yet.");
            return;
        }

        const searchTerm = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const filteredRequests = requests.filter(request => {
            const searchableText = [
                request.title,
                request.category,
                request.region,
                request.description,
                formatStatus(request.status || "pending")
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return searchableText.includes(searchTerm);
        });

        if (!filteredRequests.length) {
            showGridMessage("No requests match your search.");
            return;
        }

        requestsGrid.innerHTML = filteredRequests.map(request => {
            const id = escapeHTML(request.id);
            const title = escapeHTML(request.title || "Untitled Request");
            const category = escapeHTML(request.category || "General");
            const region = escapeHTML(request.region || "Location not specified");
            const status = request.status || "pending";

            const canEdit = !terminalStatuses.includes(status);
            const canDelete = status === "pending";

            return `
            <article class="manage-card">

                <div class="manage-card-header">
                    <h3 class="manage-card-title">
                        ${title}
                    </h3>

                    <p class="manage-card-meta">
                        <i class="fa-solid ${getCategoryIcon(category)}"></i>
                        ${category} &bull; ${region}
                    </p>
                </div>

                <div class="status-row">
                    <span class="status-badge ${getStatusClass(status)}">
                        <i class="fa-solid ${getStatusIcon(status)}"></i>
                        ${escapeHTML(formatStatus(status))}
                    </span>

                    <span class="status-label">Status</span>
                </div>

                <div class="card-details-action">
                    <button
                        type="button"
                        class="btn-manage-details"
                        data-action="details"
                        data-id="${id}"
                    >
                        <i class="fa-regular fa-eye"></i>
                        <span>Read Request Details</span>
                    </button>
                </div>

                <div class="card-actions">
                    ${canEdit
                    ? `
                                <button
                                    type="button"
                                    class="action-pill"
                                    data-action="edit"
                                    data-id="${id}"
                                >
                                    <i class="fa-regular fa-pen-to-square"></i>
                                    Edit
                                </button>
                            `
                    : `
                                <button type="button" class="action-pill" disabled>
                                    <i class="fa-solid fa-lock"></i>
                                    Edit unavailable
                                </button>
                            `
                }

                    ${canDelete
                    ? `
                                <button
                                    type="button"
                                    class="action-pill text-danger"
                                    data-action="delete"
                                    data-id="${id}"
                                    data-title="${title}"
                                >
                                    <i class="fa-regular fa-trash-can"></i>
                                    Delete
                                </button>
                            `
                    : `
                                <button type="button" class="action-pill" disabled>
                                    <i class="fa-solid fa-lock"></i>
                                    Delete unavailable
                                </button>
                            `
                }
                </div>

            </article>
        `;
        }).join("");
    }

    // ------------------------------------------
    // REQUEST DETAILS
    // ------------------------------------------

    async function openRequestDetails(id) {
        selectedRequestId = id;

        const titleElement = document.getElementById("requestDetailsTitle");
        const subtitleElement = document.getElementById("requestDetailsSubtitle");
        const bodyElement = document.getElementById("requestDetailsBody");

        if (titleElement) {
            titleElement.textContent = "Request Details";
        }

        if (subtitleElement) {
            subtitleElement.textContent = `Request #${id}`;
        }

        bodyElement.innerHTML = `
            <div class="text-center py-4">
                <div class="spinner-border text-success"></div>
                <p class="mt-2 text-secondary">Loading request details...</p>
            </div>
        `;

        detailsEditButton.classList.add("d-none");
        detailsModal.show();

        try {
            const result = await apiRequest(
                `/requests/${encodeURIComponent(id)}`
            );

            const request = getRequestObject(result);

            if (!request || !request.id) {
                throw new Error("Request details were not found.");
            }

            selectedRequestId = request.id;

            const status = request.status || "pending";
            const category = request.category || "General";
            const region = request.region || "Not specified";
            const urgency = request.urgency || "medium";

            const canEdit = !terminalStatuses.includes(status);

            if (titleElement) {
                titleElement.textContent = request.title || "Request Details";
            }

            if (subtitleElement) {
                subtitleElement.textContent = `Request #${request.id}`;
            }

            bodyElement.innerHTML = `
                <div class="modal-meta-strip">

                    <span class="status-badge ${getStatusClass(status)}">
                        <i class="fa-solid ${getStatusIcon(status)}"></i>
                        ${escapeHTML(formatStatus(status))}
                    </span>

                    <span class="modal-meta-tag">
                        <i class="fa-solid ${getCategoryIcon(category)}"></i>
                        ${escapeHTML(category)}
                    </span>

                    <span class="modal-meta-tag">
                        <i class="fa-solid fa-location-dot"></i>
                        ${escapeHTML(region)}
                    </span>

                    <span class="modal-meta-tag">
                        <i class="fa-solid fa-clock"></i>
                        ${escapeHTML(urgency)} Priority
                    </span>

                </div>

                <div class="modal-section">
                    <h6 class="modal-section-title">
                        <i class="fa-solid fa-align-left"></i>
                        Request Description
                    </h6>

                    <p class="modal-description-text">
                        ${escapeHTML(request.description || "No description provided.")}
                    </p>
                </div>

                <div class="modal-section">
                    <h6 class="modal-section-title">
                        <i class="fa-solid fa-circle-info"></i>
                        Request Information
                    </h6>

                    <div class="modal-details-grid">

                        <div class="modal-stat-box">
                            <span>Submitted By</span>
                            <strong>${escapeHTML(request.user?.name || "You")}</strong>
                        </div>

                        <div class="modal-stat-box">
                            <span>Submitted At</span>
                            <strong>${escapeHTML(formatDate(request.createdAt))}</strong>
                        </div>

                        <div class="modal-stat-box">
                            <span>Contact Phone</span>
                            <strong>${escapeHTML(request.contactPhone || "Not available")}</strong>
                        </div>

                    </div>
                </div>
            `;

            detailsEditButton.classList.toggle("d-none", !canEdit);

        } catch (error) {
            console.error("Failed to load request details:", error);

            bodyElement.innerHTML = `
                <div class="alert alert-danger mb-0">
                    ${escapeHTML(error.message || "Could not load request details.")}
                </div>
            `;
        }
    }

    // ------------------------------------------
    // EDIT REQUEST
    // ------------------------------------------

    async function openEditModal(id) {
        selectedRequestId = id;

        editForm.reset();
        editError.classList.add("d-none");

        document.getElementById("editTitle").value = "";
        document.getElementById("editCategory").value = "";
        document.getElementById("editRegion").value = "";
        document.getElementById("editUrgency").value = "medium";
        document.getElementById("editDescription").value = "";
        document.getElementById("editContactPhone").value = "";

        editModal.show();

        try {
            const result = await apiRequest(
                `/requests/${encodeURIComponent(id)}`
            );

            const request = getRequestObject(result);

            if (!request || !request.id) {
                throw new Error("Request was not found.");
            }

            if (terminalStatuses.includes(request.status)) {
                throw new Error("This request can no longer be edited.");
            }

            selectedRequestId = request.id;

            document.getElementById("editTitle").value = request.title || "";
            document.getElementById("editCategory").value = request.category || "";
            document.getElementById("editRegion").value = request.region || "";
            document.getElementById("editUrgency").value = request.urgency || "medium";
            document.getElementById("editDescription").value = request.description || "";
            document.getElementById("editContactPhone").value = request.contactPhone || "";

        } catch (error) {
            editError.textContent =
                error.message || "Could not load request information.";

            editError.classList.remove("d-none");
        }
    }

    // ------------------------------------------
    // UPDATE REQUEST
    // ------------------------------------------

    editForm.addEventListener("submit", async event => {
        event.preventDefault();

        if (!selectedRequestId) return;

        editError.classList.add("d-none");

        const payload = {
            title: document.getElementById("editTitle").value.trim(),
            category: document.getElementById("editCategory").value.trim(),
            region: document.getElementById("editRegion").value.trim(),
            urgency: document.getElementById("editUrgency").value,
            description: document.getElementById("editDescription").value.trim(),
            contactPhone: document.getElementById("editContactPhone").value.trim()
        };

        if (
            !payload.title ||
            !payload.category ||
            !payload.region ||
            !payload.description
        ) {
            editError.textContent = "Please fill in all required fields.";
            editError.classList.remove("d-none");
            return;
        }

        saveButton.disabled = true;
        saveButton.innerHTML = `
            <span class="spinner-border spinner-border-sm me-1"></span>
            Saving...
        `;

        try {
            await apiRequest(
                `/requests/${encodeURIComponent(selectedRequestId)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                }
            );

            editModal.hide();
            await loadMyRequests();

        } catch (error) {
            console.error("Failed to update request:", error);

            editError.textContent =
                error.message || "Could not update this request.";

            editError.classList.remove("d-none");

        } finally {
            saveButton.disabled = false;
            saveButton.innerHTML = `
                <i class="fa-solid fa-floppy-disk me-1"></i>
                Save Changes
            `;
        }
    });

    // ------------------------------------------
    // DELETE REQUEST
    // ------------------------------------------

    function openDeleteModal(id, title) {
        requestToDelete = id;

        deleteError.classList.add("d-none");

        document.getElementById("deleteRequestMessage").textContent =
            `Are you sure you want to delete "${title}"? This action cannot be undone.`;

        deleteModal.show();
    }

    confirmDeleteButton.addEventListener("click", async () => {
        if (!requestToDelete) return;

        confirmDeleteButton.disabled = true;
        confirmDeleteButton.innerHTML = `
            <span class="spinner-border spinner-border-sm me-1"></span>
            Deleting...
        `;

        deleteError.classList.add("d-none");

        try {
            await apiRequest(
                `/requests/${encodeURIComponent(requestToDelete)}`,
                {
                    method: "DELETE"
                }
            );

            deleteModal.hide();
            requestToDelete = null;

            await loadMyRequests();

        } catch (error) {
            console.error("Failed to delete request:", error);

            deleteError.textContent =
                error.message || "Could not delete this request.";

            deleteError.classList.remove("d-none");

        } finally {
            confirmDeleteButton.disabled = false;
            confirmDeleteButton.innerHTML = `
                <i class="fa-regular fa-trash-can me-1"></i>
                Yes, Delete
            `;
        }
    });

    // ------------------------------------------
    // CARD ACTIONS
    // ------------------------------------------

    requestsGrid.addEventListener("click", event => {
        const button = event.target.closest("[data-action]");

        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;

        if (!id) return;

        if (action === "details") {
            openRequestDetails(id);
        }

        if (action === "edit") {
            openEditModal(id);
        }

        if (action === "delete") {
            openDeleteModal(id, button.dataset.title || "this request");
        }
    });

    // ------------------------------------------
    // EDIT FROM DETAILS MODAL
    // ------------------------------------------

    detailsEditButton.addEventListener("click", () => {
        if (!selectedRequestId) return;

        const id = selectedRequestId;

        detailsModal.hide();

        detailsModalElement.addEventListener(
            "hidden.bs.modal",
            function handleHidden() {
                openEditModal(id);
            },
            { once: true }
        );
    });

    // ------------------------------------------
    // SEARCH MY REQUESTS
    // ------------------------------------------

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            renderRequests();
        });
    }

    // ------------------------------------------
    // INITIAL LOAD
    // ------------------------------------------

    loadMyRequests();
});