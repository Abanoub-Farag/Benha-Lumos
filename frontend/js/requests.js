/**
 * Lumos Requests Module
 * Uses shared api.js and auth.js
 */

// ==========================================
// Helpers
// ==========================================

const PLACEHOLDER_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'%3E%3Crect width='100%25' height='100%25' fill='%23e2e8f0'/%3E%3Ctext x='50%25' y='50%25' fill='%2364748b' font-family='sans-serif' font-size='16' text-anchor='middle' dominant-baseline='middle'%3EHelp Request%3C/text%3E%3C/svg%3E";

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

const escapeHtml = value => value == null ? '' : String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
})[char]);

const showNotification = (message, type = 'info') => {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.setAttribute('role', 'alert');

    alert.innerHTML = `
        <span>${escapeHtml(message)}</span>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;

    (document.getElementById('notification-container') || document.body)
        .insertAdjacentElement('afterbegin', alert);

    setTimeout(() => alert.remove(), 5000);
};

const showLoadingState = (id = 'requests-grid') => {
    const container = document.getElementById(id);

    if (container) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="text-muted mt-3">Loading requests...</p>
            </div>
        `;
    }
};

const STATUS = {
    pending: ['fa-regular fa-clock', 'Pending', 'pending'],
    approved: ['fa-solid fa-circle-check', 'Approved', 'approved'],
    in_progress: ['fa-solid fa-spinner', 'In Progress', 'in-progress'],
    completed: ['fa-solid fa-check-double', 'Completed', 'completed'],
    rejected: ['fa-solid fa-circle-xmark', 'Rejected', 'rejected'],
    cancelled: ['fa-solid fa-ban', 'Cancelled', 'cancelled']
};

const URGENCY = {
    low: ['fa-solid fa-circle text-success', 'Low'],
    medium: ['fa-solid fa-circle text-warning', 'Medium'],
    high: ['fa-solid fa-circle text-danger', 'High'],
    critical: ['fa-solid fa-fire text-danger', 'Critical']
};

const getStatusBadge = status => {
    const [icon, label, className] = STATUS[status] || STATUS.pending;

    return `
        <span class="status-badge ${className}">
            <i class="${icon}"></i> ${escapeHtml(label)}
        </span>
    `;
};

const getUrgencyBadge = urgency => {
    const [icon, label] = URGENCY[urgency] || URGENCY.medium;

    return `
        <span class="urgency-badge">
            <i class="${icon}"></i> ${label}
        </span>
    `;
};

const buildQuery = filters => new URLSearchParams(
    Object.entries(filters || {}).filter(([, value]) =>
        value != null && value !== '' && value !== 'all'
    )
).toString();

const requestUrl = id => `/requests/${encodeURIComponent(id)}`;

const defaultResponse = {
    items: [],
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1
};

// ==========================================
// API
// ==========================================

const apiRequest = async (url, options) => {
    const result = await apiFetch(url, options);
    return result.data;
};

const fetchRequests = async (filters = {}) => {
    const query = buildQuery(filters);

    return (
        await apiRequest(`/requests${query ? `?${query}` : ''}`)
    ) || defaultResponse;
};

const fetchMyRequests = async (filters = {}) => {
    const query = buildQuery(filters);

    return (
        await apiRequest(`/requests/mine${query ? `?${query}` : ''}`)
    ) || defaultResponse;
};

const fetchRequestById = id => apiRequest(requestUrl(id));

const createRequest = data => apiRequest('/requests', {
    method: 'POST',
    body: data
});

const updateRequest = (id, data) => apiRequest(requestUrl(id), {
    method: 'PUT',
    body: data
});

const deleteRequest = async id => {
    await apiFetch(requestUrl(id), {
        method: 'DELETE'
    });

    return true;
};

const updateRequestStatus = (id, status) => apiRequest(`${requestUrl(id)}/status`, {
    method: 'PATCH',
    body: { status }
});

const createOffer = (id, message) => apiRequest(`${requestUrl(id)}/offers`, {
    method: 'POST',
    body: { message: message || null }
});

const updateOfferStatus = (id, status) => apiRequest(
    `/requests/offers/${encodeURIComponent(id)}`,
    {
        method: 'PATCH',
        body: { status }
    }
);

// ==========================================
// Shared UI Helpers
// ==========================================

const dateText = date => {
    if (!date) return 'Date not available';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return 'Date not available';
    }

    return escapeHtml(parsedDate.toLocaleDateString());
};

const detailLink = id =>
    `Request-Details.html?id=${encodeURIComponent(id)}`;

const setButtonLoading = (button, text) => {
    if (!button) return;

    button.disabled = true;
    button.dataset.originalHtml ??= button.innerHTML;

    button.innerHTML = `
        <span class="spinner-border spinner-border-sm me-1"></span>
        ${text}
    `;
};

const restoreButton = button => {
    if (!button) return;

    button.disabled = false;

    if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
        delete button.dataset.originalHtml;
    }
};

const showError = (container, message, type = 'danger') => {
    if (!container) return;

    container.innerHTML = `
        <div class="alert alert-${type}">
            <i class="fa-solid fa-triangle-exclamation me-2"></i>
            ${escapeHtml(message)}
        </div>
    `;
};

const bindDebouncedInput = (input, callback, delay = 350) => {
    if (!input) return;

    let timeout;

    input.addEventListener('input', event => {
        clearTimeout(timeout);

        timeout = setTimeout(() => {
            callback(event.target.value.trim());
        }, delay);
    });
};

const bindPagination = (container, page, totalPages, callback) => {
    if (!container) return;

    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let start = Math.max(1, page - 3);
    let end = Math.min(totalPages, start + 6);

    if (end - start < 6) {
        start = Math.max(1, end - 6);
    }

    const button = (number, label = number, disabled = false, active = false) => `
        <li class="page-item ${disabled ? 'disabled' : ''} ${active ? 'active' : ''}">
            <button
                class="page-link"
                data-page="${number}"
                ${disabled ? 'disabled' : ''}>
                ${label}
            </button>
        </li>
    `;

    let html = `
        <nav aria-label="Page navigation">
            <ul class="pagination pagination-sm mb-0">
                ${button(page - 1, '&laquo; Prev', page <= 1)}
    `;

    if (start > 1) {
        html += button(1);

        if (start > 2) {
            html += `
                <li class="page-item disabled">
                    <span class="page-link">&hellip;</span>
                </li>
            `;
        }
    }

    for (let i = start; i <= end; i++) {
        html += button(i, i, false, i === page);
    }

    if (end < totalPages) {
        if (end < totalPages - 1) {
            html += `
                <li class="page-item disabled">
                    <span class="page-link">&hellip;</span>
                </li>
            `;
        }

        html += button(totalPages);
    }

    html += `
                ${button(page + 1, 'Next &raquo;', page >= totalPages)}
            </ul>
        </nav>
    `;

    container.innerHTML = html;

    container.querySelectorAll('.page-link:not([disabled])').forEach(btn => {
        btn.addEventListener('click', event => {
            event.preventDefault();

            const next = Number(btn.dataset.page);

            if (next >= 1 && next <= totalPages && next !== page) {
                callback(next);
            }
        });
    });
};

// ==========================================
// Browse Requests
// ==========================================

let browseFilters = {
    page: 1,
    limit: 12,
    category: 'all',
    urgency: '',
    status: '',
    search: ''
};

const createRequestCard = request => {
    const userName = request.user?.name || 'Anonymous';

    const initials = userName.split(' ')
        .filter(Boolean)
        .map(name => name[0])
        .join('')
        .toUpperCase() || 'U';

    const description = request.description || '';

    return `
        <article class="request-card">

            <div class="card-media">
                <img
                    src="${PLACEHOLDER_SVG}"
                    alt="${escapeHtml(request.title)}"
                    class="w-100 h-100 object-fit-cover">

                <span class="card-user-badge" title="${escapeHtml(userName)}">
                    @${escapeHtml(initials.toLowerCase())}
                </span>
            </div>

            <div class="card-body">

                <div class="card-tags">
                    ${getStatusBadge(request.status)}
                    <span class="category-tag">${escapeHtml(request.category)}</span>
                </div>

                <h3 class="card-title">${escapeHtml(request.title)}</h3>

                <p class="card-location">
                    <i class="fa-solid fa-location-dot"></i>
                    ${escapeHtml(request.region)}, Egypt
                </p>

                <p class="card-desc">
                    ${escapeHtml(description.substring(0, 120))}
                    ${description.length > 120 ? '...' : ''}
                </p>

                <div class="card-meta">
                    <small class="text-muted">
                        <i class="fa-solid fa-calendar"></i>
                        ${dateText(request.createdAt)}
                    </small>

                    <small class="text-muted ms-2">
                        ${getUrgencyBadge(request.urgency)}
                    </small>
                </div>

                <a href="${detailLink(request.id)}" class="card-btn">
                    <span>View Details</span>
                    <i class="fa-solid fa-arrow-right"></i>
                </a>

            </div>
        </article>
    `;
};

const renderRequestsGrid = (requests, id = 'requests-grid') => {
    const container = document.getElementById(id);

    if (!container) return;

    container.innerHTML = requests?.length
        ? requests.map(createRequestCard).join('')
        : `
            <div class="col-12 text-center py-5">
                <div class="empty-state">
                    <i
                        class="fa-solid fa-inbox"
                        style="font-size:3rem;color:var(--text-secondary);margin-bottom:1rem">
                    </i>

                    <h4 class="text-muted">No requests found</h4>

                    <p class="text-secondary">
                        Try adjusting your filters or search terms.
                    </p>

                    <a href="Create-Request.html" class="btn btn-primary mt-3">
                        <i class="fa-solid fa-plus"></i>
                        Create Request
                    </a>
                </div>
            </div>
        `;
};

const loadBrowseRequests = async () => {
    showLoadingState();

    try {
        const data = await fetchRequests(browseFilters);

        renderRequestsGrid(data.items || []);

        let pagination = document.getElementById('requests-pagination');

        if (!pagination) {
            pagination = document.createElement('div');
            pagination.id = 'requests-pagination';
            pagination.className = 'd-flex justify-content-center my-4';

            document.getElementById('requests-grid')
                ?.insertAdjacentElement('afterend', pagination);
        }

        bindPagination(
            pagination,
            data.page,
            data.totalPages,
            page => {
                browseFilters.page = page;
                loadBrowseRequests();

                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            }
        );

    } catch (error) {
        const needsLogin = error.status === 401;
        const container = document.getElementById('requests-grid');

        if (!container) return;

        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-${needsLogin ? 'warning' : 'danger'}
                    d-flex align-items-center justify-content-between flex-wrap gap-3">

                    <span>
                        <i class="fa-solid ${needsLogin ? 'fa-lock' : 'fa-triangle-exclamation'} me-2"></i>
                        ${escapeHtml(
                            needsLogin
                                ? 'Sign in to browse community requests.'
                                : error.message || 'Failed to load requests'
                        )}
                    </span>

                    ${needsLogin
                        ? '<a class="btn btn-primary btn-sm" href="../public pages/lumos-login.html">Sign in</a>'
                        : ''
                    }

                </div>
            </div>
        `;

        if (!needsLogin) {
            showNotification(error.message || 'Failed to load requests', 'danger');
        }
    }
};

const initBrowseRequestsPage = () => {
    const container = document.getElementById('requests-grid');

    if (!container) return;

    const isAdmin = auth.getUser()?.role === 'admin';
    const statusFilter = document.getElementById('statusFilter');

    if (statusFilter && !isAdmin) {
        const controls = statusFilter.closest('.filter-controls');

        if (controls) {
            controls.style.display = 'none';
        } else {
            statusFilter.style.display = 'none';
        }

        browseFilters.status = '';
    }

    if (statusFilter && isAdmin) {
        statusFilter.innerHTML = `
            <option value="">All Statuses</option>

            ${Object.entries(STATUS).map(([value, config]) =>
                `<option value="${value}">${config[1]}</option>`
            ).join('')}
        `;
    }

    if (!auth.isAuthenticated()) {
        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-warning
                    d-flex align-items-center justify-content-between flex-wrap gap-3">

                    <span>
                        <i class="fa-solid fa-lock me-2"></i>
                        Sign in to browse community requests and offer help.
                    </span>

                    <a class="btn btn-primary btn-sm"
                        href="../public pages/lumos-login.html">
                        Sign in
                    </a>

                </div>
            </div>
        `;

        return;
    }

    $$('.filter-chip').forEach(chip => {
        chip.addEventListener('click', event => {
            event.preventDefault();

            $$('.filter-chip').forEach(item => {
                item.classList.remove('active');
            });

            chip.classList.add('active');

            browseFilters.category = chip.dataset.filter || 'all';
            browseFilters.page = 1;

            loadBrowseRequests();
        });
    });

    const urgency = document.getElementById('urgencyFilter');

    urgency?.addEventListener('change', () => {
        browseFilters.urgency = urgency.value;
        browseFilters.page = 1;

        loadBrowseRequests();
    });

    if (statusFilter && isAdmin) {
        statusFilter.addEventListener('change', () => {
            browseFilters.status = statusFilter.value;
            browseFilters.page = 1;

            loadBrowseRequests();
        });
    }

    bindDebouncedInput(
        $('.donation-search input'),
        value => {
            browseFilters.search = value;
            browseFilters.page = 1;

            loadBrowseRequests();
        }
    );

    loadBrowseRequests();
};

// ==========================================
// Create Request
// ==========================================

const initCreateRequestPage = () => {
    const form = $('.form-card');

    if (!form || !auth.requireAuth()) return;

    form.addEventListener('submit', async event => {
        event.preventDefault();

        const formData = new FormData(form);
        const payload = new FormData();

        payload.append('title', formData.get('title')?.trim() || '');
        payload.append('category', formData.get('category') || '');
        payload.append('region', formData.get('region') || '');
        payload.append('description', formData.get('description')?.trim() || '');
        payload.append('urgency', formData.get('urgency') || 'medium');
        payload.append('contactPhone', formData.get('contact_phone')?.trim() || '');

        const image = formData.get('image');

        if (image instanceof File && image.size > 0) {
            if (image.size > 2 * 1024 * 1024) {
                showNotification('Image size must not exceed 2 MB.', 'danger');
                return;
            }

            payload.append('image', image);
        }

        const requiredFields = [
            ['title', 'Title is required.'],
            ['category', 'Please select a category.'],
            ['region', 'Please select a region.'],
            ['description', 'Description is required.']
        ];

        for (const [field, message] of requiredFields) {
            if (!payload.get(field)) {
                showNotification(message, 'danger');
                return;
            }
        }

        const button =
            $('.submit-btn', form) ||
            $('button[type="submit"]', form);

        setButtonLoading(button, 'Creating...');

        try {
            await createRequest(payload);

            showNotification(
                'Request created successfully! Waiting for admin approval.',
                'success'
            );

            setTimeout(() => {
                window.location.href = 'users-manage.html';
            }, 1500);

        } catch (error) {
            restoreButton(button);

            showNotification(
                Array.isArray(error.errors)
                    ? error.errors.map(item => item.message).join(' | ')
                    : error.message || 'Failed to create request',
                'danger'
            );
        }
    });
};

// ==========================================
// Request Details
// ==========================================

const initRequestDetailsPage = async () => {
    const container = document.getElementById('request-detail');

    if (!container) return;

    const requestId = new URLSearchParams(location.search).get('id');

    if (!requestId?.trim()) {
        showError(container, 'No request ID specified.');

        container.insertAdjacentHTML(
            'beforeend',
            '<a href="Browse-Requests.html" class="alert-link">Browse all requests</a>'
        );

        return;
    }

    showLoadingState('request-detail');

    let request;

    try {
        request = await fetchRequestById(requestId);

    } catch (error) {
        showError(container, error.message || 'Failed to load request');

        container.insertAdjacentHTML(
            'beforeend',
            '<div class="mt-2"><a href="Browse-Requests.html" class="btn btn-sm btn-outline-danger">Back to Requests</a></div>'
        );

        return;
    }

    if (!request) {
        showError(
            container,
            'Request not found or is no longer available.',
            'warning'
        );

        return;
    }

    const user = auth.getUser();
    const isOwner = user && String(request.userId) === String(user.id);
    const isAdmin = user?.role === 'admin';

    const offers = request.offers || [];

    const canOffer =
        request.status === 'approved' &&
        user &&
        !isOwner;

    const created = new Date(request.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    const canEdit = isOwner && ['pending', 'approved'].includes(request.status);
    const canDelete = isOwner && request.status === 'pending';

    const canAdminEdit =
        isAdmin &&
        !['completed', 'rejected', 'cancelled'].includes(request.status);

    const adminButton = (status, label, icon, color) => `
        <button
            class="btn btn-sm btn-${color} admin-status-btn"
            data-status="${status}">
            <i class="fa-solid ${icon}"></i>
            ${label}
        </button>
    `;

    container.innerHTML = `
        <div class="request-detail-hero">
            <img
                src="${PLACEHOLDER_SVG}"
                alt="${escapeHtml(request.title)}"
                class="detail-image w-100"
                style="max-height:320px;object-fit:cover;border-radius:12px">
        </div>

        <div class="request-detail-content mt-4">

            <div class="detail-header d-flex justify-content-between
                align-items-start mb-3 flex-wrap gap-2">

                <div>
                    <h1 class="detail-title mb-1">
                        ${escapeHtml(request.title)}
                    </h1>

                    <p class="detail-meta text-muted">
                        <i class="fa-solid fa-user"></i>
                        Posted by ${escapeHtml(request.user?.name || 'Community Member')}

                        <span class="ms-3">
                            <i class="fa-solid fa-calendar"></i>
                            ${escapeHtml(created)}
                        </span>
                    </p>
                </div>

                <div class="detail-badges d-flex gap-2 flex-wrap">
                    ${getStatusBadge(request.status)}
                    ${getUrgencyBadge(request.urgency)}
                </div>

            </div>

            <div class="detail-info-grid row g-3 mb-4">

                ${[
                    ['Category', escapeHtml(request.category)],
                    ['Location', `${escapeHtml(request.region)}, Egypt`],
                    [
                        'Contact',
                        request.contactPhone
                            ? escapeHtml(request.contactPhone)
                            : '<span class="text-muted fst-italic">Hidden</span>'
                    ],
                    [
                        'Offers',
                        `${offers.length} offer${offers.length !== 1 ? 's' : ''}`
                    ]
                ].map(([label, value]) => `
                    <div class="col-6 col-md-3">
                        <div class="p-3 border rounded h-100">
                            <span class="text-muted d-block small">${label}</span>
                            <strong>${value}</strong>
                        </div>
                    </div>
                `).join('')}

            </div>

            <div class="detail-section mb-4">
                <h3>Description</h3>

                <p
                    class="detail-description text-secondary"
                    style="white-space:pre-line">
                    ${escapeHtml(request.description)}
                </p>
            </div>

            <div id="offers-container"></div>

            ${canAdminEdit ? `
                <div class="detail-section mb-4 p-3 border rounded bg-light">

                    <h5 class="mb-3">
                        <i class="fa-solid fa-shield-halved text-primary"></i>
                        Admin Actions
                    </h5>

                    <div class="d-flex gap-2 flex-wrap">

                        ${request.status !== 'approved'
                            ? adminButton('approved', 'Approve', 'fa-check', 'success')
                            : ''
                        }

                        ${request.status !== 'in_progress'
                            ? adminButton('in_progress', 'In Progress', 'fa-spinner', 'info text-white')
                            : ''
                        }

                        ${adminButton('completed', 'Complete', 'fa-check-double', 'primary')}
                        ${adminButton('rejected', 'Reject', 'fa-xmark', 'danger')}
                        ${adminButton('cancelled', 'Cancel', 'fa-ban', 'secondary')}

                    </div>
                </div>
            ` : ''}

            <div class="detail-actions d-flex gap-3 mt-4 flex-wrap">

                <a href="Browse-Requests.html" class="btn btn-outline-secondary">
                    <i class="fa-solid fa-arrow-left"></i>
                    Back to Requests
                </a>

                ${canEdit ? `
                    <button class="btn btn-outline-info" id="edit-own-request-btn">
                        <i class="fa-solid fa-pen-to-square"></i>
                        Edit Request
                    </button>
                ` : ''}

                ${canDelete ? `
                    <button class="btn btn-outline-danger" id="delete-own-request-btn">
                        <i class="fa-solid fa-trash"></i>
                        Delete Request
                    </button>
                ` : ''}

                ${canOffer ? `
                    <button class="btn btn-primary" id="open-offer-modal-btn">
                        <i class="fa-solid fa-hand-holding-heart"></i>
                        I Can Help
                    </button>
                ` : ''}

                ${!user && request.status === 'approved' ? `
                    <a
                        href="../public pages/lumos-login.html?next=${encodeURIComponent(location.href)}"
                        class="btn btn-primary">
                        <i class="fa-solid fa-hand-holding-heart"></i>
                        Login to Help
                    </a>
                ` : ''}

            </div>
        </div>

        <!-- Offer Modal -->
        <div
            class="modal fade"
            id="offerModal"
            tabindex="-1"
            aria-labelledby="offerModalLabel"
            aria-hidden="true">

            <div class="modal-dialog">
                <div class="modal-content">

                    <div class="modal-header">
                        <h5 class="modal-title" id="offerModalLabel">
                            <i class="fa-solid fa-hand-holding-heart text-primary me-2"></i>
                            Offer Assistance
                        </h5>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close">
                        </button>
                    </div>

                    <div class="modal-body">

                        <p class="text-muted small">
                            Let the requester know how you can help fulfill this request.
                        </p>

                        <div id="offer-modal-error" class="alert alert-danger d-none"></div>

                        <div class="mb-3">
                            <label for="offerMessage" class="form-label">
                                Message <span class="text-muted">(optional)</span>
                            </label>

                            <textarea
                                class="form-control"
                                id="offerMessage"
                                rows="3"
                                maxlength="500"
                                placeholder="I have the requested items and can deliver them...">
                            </textarea>

                            <div class="form-text">Max 500 characters.</div>
                        </div>

                    </div>

                    <div class="modal-footer">

                        <button
                            type="button"
                            class="btn btn-secondary"
                            data-bs-dismiss="modal">
                            Cancel
                        </button>

                        <button
                            type="button"
                            class="btn btn-primary"
                            id="submit-offer-btn">
                            <i class="fa-solid fa-paper-plane"></i>
                            Send Offer
                        </button>

                    </div>

                </div>
            </div>
        </div>

        <!-- Edit Own Request Modal -->
        <div
            class="modal fade"
            id="editOwnRequestModal"
            tabindex="-1"
            aria-hidden="true">

            <div class="modal-dialog modal-lg">
                <div class="modal-content">

                    <div class="modal-header">
                        <h5 class="modal-title">Edit Help Request</h5>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close">
                        </button>
                    </div>

                    <div class="modal-body">

                        <form id="editOwnRequestForm">

                            <div class="mb-3">
                                <label class="form-label">
                                    Title <span class="text-danger">*</span>
                                </label>

                                <input
                                    type="text"
                                    class="form-control"
                                    id="editOwnTitle"
                                    value="${escapeHtml(request.title)}"
                                    required>
                            </div>

                            <div class="row">

                                <div class="col-md-6 mb-3">
                                    <label class="form-label">
                                        Category <span class="text-danger">*</span>
                                    </label>

                                    <select class="form-select" id="editOwnCategory" required>
                                        ${[
                                            'Education',
                                            'Food & Essentials',
                                            'Clothing',
                                            'Medical & Healthcare',
                                            'Shelter & Bedding',
                                            'Other'
                                        ].map(value => `
                                            <option
                                                value="${escapeHtml(value)}"
                                                ${request.category === value ? 'selected' : ''}>
                                                ${escapeHtml(value)}
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>

                                <div class="col-md-6 mb-3">
                                    <label class="form-label">
                                        Region <span class="text-danger">*</span>
                                    </label>

                                    <select class="form-select" id="editOwnRegion" required>
                                        ${[
                                            'Alexandria',
                                            'Cairo',
                                            'Giza',
                                            'Fayoum',
                                            'Aswan',
                                            'Luxor',
                                            'Port Said',
                                            'Suez',
                                            'Other Region'
                                        ].map(value => `
                                            <option
                                                value="${value}"
                                                ${request.region === value ? 'selected' : ''}>
                                                ${value}
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>

                            </div>

                            <div class="row">

                                <div class="col-md-6 mb-3">
                                    <label class="form-label">Urgency</label>

                                    <select class="form-select" id="editOwnUrgency">
                                        ${Object.keys(URGENCY).map(value => `
                                            <option
                                                value="${value}"
                                                ${request.urgency === value ? 'selected' : ''}>
                                                ${value[0].toUpperCase() + value.slice(1)}
                                            </option>
                                        `).join('')}
                                    </select>
                                </div>

                                <div class="col-md-6 mb-3">
                                    <label class="form-label">Contact Phone</label>

                                    <input
                                        type="tel"
                                        class="form-control"
                                        id="editOwnPhone"
                                        value="${escapeHtml(request.contactPhone || '')}">
                                </div>

                            </div>

                            <div class="mb-3">
                                <label class="form-label">
                                    Description <span class="text-danger">*</span>
                                </label>

                                <textarea
                                    class="form-control"
                                    id="editOwnDescription"
                                    rows="4"
                                    required>${escapeHtml(request.description)}</textarea>
                            </div>

                            <div id="edit-own-error" class="alert alert-danger d-none"></div>

                        </form>

                    </div>

                    <div class="modal-footer">

                        <button
                            type="button"
                            class="btn btn-secondary"
                            data-bs-dismiss="modal">
                            Cancel
                        </button>

                        <button
                            type="button"
                            class="btn btn-primary"
                            id="saveOwnRequestBtn">
                            <i class="fa-solid fa-floppy-disk"></i>
                            Save Changes
                        </button>

                    </div>

                </div>
            </div>
        </div>
    `;

    // Offers
    if (isOwner || isAdmin) {
        const offersContainer = document.getElementById('offers-container');

        if (offersContainer) {
            offersContainer.innerHTML = `
                <div class="detail-section border-top pt-4 mb-4">

                    <h3>
                        Help Offers
                        <span class="badge bg-secondary">${offers.length}</span>
                    </h3>

                    ${offers.length ? `
                        <div class="list-group mt-3">

                            ${offers.map(offer => {
                                const color =
                                    offer.status === 'accepted'
                                        ? 'success'
                                        : offer.status === 'declined'
                                            ? 'danger'
                                            : 'warning';

                                return `
                                    <div
                                        class="list-group-item"
                                        id="offer-item-${escapeHtml(offer.id)}">

                                        <div class="d-flex justify-content-between
                                            align-items-start flex-wrap gap-2">

                                            <div class="flex-grow-1">

                                                <div class="fw-bold">
                                                    ${escapeHtml(offer.user?.name || 'Community Member')}
                                                </div>

                                                <p class="mb-1 text-muted">
                                                    ${offer.message
                                                        ? `"${escapeHtml(offer.message)}"`
                                                        : '<em>No message attached</em>'
                                                    }
                                                </p>

                                                <small class="text-secondary">
                                                    <i class="fa-regular fa-clock"></i>
                                                    ${dateText(offer.createdAt)}
                                                </small>

                                            </div>

                                            <div class="d-flex align-items-center gap-2 flex-wrap">

                                                <span class="badge bg-${color}">
                                                    ${escapeHtml(offer.status)}
                                                </span>

                                                ${isOwner && offer.status === 'pending' ? `
                                                    <button
                                                        class="btn btn-sm btn-success offer-action-btn"
                                                        data-offer-id="${escapeHtml(offer.id)}"
                                                        data-status="accepted">
                                                        <i class="fa-solid fa-check"></i>
                                                        Accept
                                                    </button>

                                                    <button
                                                        class="btn btn-sm btn-outline-danger offer-action-btn"
                                                        data-offer-id="${escapeHtml(offer.id)}"
                                                        data-status="declined">
                                                        <i class="fa-solid fa-xmark"></i>
                                                        Decline
                                                    </button>
                                                ` : ''}

                                            </div>

                                        </div>
                                    </div>
                                `;
                            }).join('')}

                        </div>
                    ` : '<p class="text-muted">No offers submitted yet.</p>'}

                </div>
            `;

            $$('.offer-action-btn', offersContainer).forEach(button => {
                button.addEventListener('click', async () => {
                    setButtonLoading(button, 'Updating...');

                    try {
                        await updateOfferStatus(
                            button.dataset.offerId,
                            button.dataset.status
                        );

                        showNotification(
                            `Offer ${button.dataset.status} successfully`,
                            'success'
                        );

                        setTimeout(initRequestDetailsPage, 600);

                    } catch (error) {
                        restoreButton(button);

                        showNotification(
                            error.message || 'Failed to update offer',
                            'danger'
                        );
                    }
                });
            });
        }
    }

    // Admin status actions
    $$('.admin-status-btn', container).forEach(button => {
        button.addEventListener('click', async () => {
            const status = button.dataset.status;

            if (
                ['rejected', 'cancelled'].includes(status) &&
                !confirm(
                    `Are you sure you want to ${status === 'rejected' ? 'reject' : 'cancel'} this request?`
                )
            ) {
                return;
            }

            setButtonLoading(button, 'Updating...');

            try {
                await updateRequestStatus(requestId, status);

                showNotification(
                    `Request status updated to "${status}"`,
                    'success'
                );

                setTimeout(initRequestDetailsPage, 600);

            } catch (error) {
                restoreButton(button);

                showNotification(
                    error.message || 'Failed to update status',
                    'danger'
                );
            }
        });
    });

    // Offer modal
    $('#open-offer-modal-btn')?.addEventListener('click', () => {
        if (auth.requireAuth()) {
            new bootstrap.Modal($('#offerModal')).show();
        }
    });

    $('#submit-offer-btn')?.addEventListener('click', async buttonEvent => {
        const button = buttonEvent.currentTarget;
        const errorBox = $('#offer-modal-error');
        const message = $('#offerMessage').value.trim();

        errorBox.classList.add('d-none');

        setButtonLoading(button, 'Sending...');

        try {
            await createOffer(requestId, message || null);

            showNotification(
                'Offer submitted! Thank you for helping.',
                'success'
            );

            bootstrap.Modal.getInstance($('#offerModal'))?.hide();

            setTimeout(initRequestDetailsPage, 600);

        } catch (error) {
            restoreButton(button);

            errorBox.textContent = error.message || 'Failed to submit offer';
            errorBox.classList.remove('d-none');
        }
    });

    // Edit own request
    const editModalElement = $('#editOwnRequestModal');

    const editModal = new bootstrap.Modal(editModalElement);

    $('#edit-own-request-btn')?.addEventListener('click', () => {
        editModal.show();
    });

    $('#saveOwnRequestBtn')?.addEventListener('click', async buttonEvent => {
        const button = buttonEvent.currentTarget;

        const value = id => $(`#editOwn${id}`).value.trim();

        const payload = {
            title: value('Title'),
            category: value('Category'),
            region: value('Region'),
            urgency: value('Urgency'),
            contactPhone: value('Phone') || null,
            description: value('Description')
        };

        const errorBox = $('#edit-own-error');

        if (!payload.title || !payload.description) {
            errorBox.textContent = 'Title and Description are required.';
            errorBox.classList.remove('d-none');
            return;
        }

        errorBox.classList.add('d-none');

        setButtonLoading(button, 'Saving...');

        try {
            await updateRequest(requestId, payload);

            showNotification('Request updated successfully', 'success');

            editModal.hide();

            setTimeout(initRequestDetailsPage, 600);

        } catch (error) {
            restoreButton(button);

            errorBox.textContent = error.message || 'Failed to update request';
            errorBox.classList.remove('d-none');
        }
    });

    // Delete own request
    $('#delete-own-request-btn')?.addEventListener('click', async buttonEvent => {
        const button = buttonEvent.currentTarget;

        if (!confirm('Are you sure you want to delete this request? This cannot be undone.')) {
            return;
        }

        button.disabled = true;

        try {
            await deleteRequest(requestId);

            showNotification('Request deleted.', 'success');

            setTimeout(() => {
                location.href = 'users-manage.html';
            }, 1000);

        } catch (error) {
            button.disabled = false;

            showNotification(
                error.message || 'Failed to delete request',
                'danger'
            );
        }
    });
};

// ==========================================
// My Requests
// ==========================================

let manageFilters = {
    page: 1,
    limit: 10,
    search: '',
    status: ''
};

const initManageRequestsPage = () => {
    const container = document.getElementById('my-requests-container');

    if (!container || !auth.requireAuth()) return;

    bindDebouncedInput(
        $('.donation-search input[type="search"]'),
        value => {
            manageFilters.search = value;
            manageFilters.page = 1;

            loadMyRequests();
        }
    );

    loadMyRequests();
};

const renderManagePagination = (page, totalPages) => {
    const wrapper = document.getElementById('my-requests-pagination');

    if (wrapper) {
        bindPagination(wrapper, page, totalPages, next => {
            manageFilters.page = next;

            loadMyRequests();

            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
};

const editRequestModalHTML = () => `
    <div class="modal fade" id="editRequestModal" tabindex="-1" aria-hidden="true">

        <div class="modal-dialog modal-lg">
            <div class="modal-content">

                <div class="modal-header">

                    <h5 class="modal-title">
                        <i class="fa-solid fa-pen-to-square me-2"></i>
                        Edit Help Request
                    </h5>

                    <button
                        type="button"
                        class="btn-close"
                        data-bs-dismiss="modal"
                        aria-label="Close">
                    </button>

                </div>

                <div class="modal-body">

                    <form id="editRequestForm">

                        <input type="hidden" id="editRequestId">

                        <div class="mb-3">
                            <label class="form-label">
                                Title <span class="text-danger">*</span>
                            </label>

                            <input
                                type="text"
                                class="form-control"
                                id="editTitle"
                                required>
                        </div>

                        <div class="row">

                            <div class="col-md-6 mb-3">
                                <label class="form-label">
                                    Category <span class="text-danger">*</span>
                                </label>

                                <select class="form-select" id="editCategory" required>
                                    ${[
                                        'Education',
                                        'Food & Essentials',
                                        'Clothing',
                                        'Medical & Healthcare',
                                        'Shelter & Bedding',
                                        'Other'
                                    ].map(value => `
                                        <option value="${escapeHtml(value)}">
                                            ${escapeHtml(value)}
                                        </option>
                                    `).join('')}
                                </select>
                            </div>

                            <div class="col-md-6 mb-3">
                                <label class="form-label">
                                    Region <span class="text-danger">*</span>
                                </label>

                                <select class="form-select" id="editRegion" required>
                                    ${[
                                        'Alexandria',
                                        'Cairo',
                                        'Giza',
                                        'Fayoum',
                                        'Aswan',
                                        'Luxor',
                                        'Port Said',
                                        'Suez',
                                        'Other Region'
                                    ].map(value => `
                                        <option value="${value}">
                                            ${value}
                                        </option>
                                    `).join('')}
                                </select>
                            </div>

                        </div>

                        <div class="row">

                            <div class="col-md-6 mb-3">
                                <label class="form-label">Urgency</label>

                                <select class="form-select" id="editUrgency">
                                    ${Object.keys(URGENCY).map(value => `
                                        <option value="${value}">
                                            ${value[0].toUpperCase() + value.slice(1)}
                                        </option>
                                    `).join('')}
                                </select>
                            </div>

                            <div class="col-md-6 mb-3">
                                <label class="form-label">Contact Phone</label>

                                <input
                                    type="tel"
                                    class="form-control"
                                    id="editPhone"
                                    placeholder="Optional">
                            </div>

                        </div>

                        <div class="mb-3">
                            <label class="form-label">
                                Description <span class="text-danger">*</span>
                            </label>

                            <textarea
                                class="form-control"
                                id="editDescription"
                                rows="4"
                                required>
                            </textarea>
                        </div>

                        <div id="editFormError" class="alert alert-danger d-none"></div>

                    </form>

                </div>

                <div class="modal-footer">

                    <button
                        type="button"
                        class="btn btn-secondary"
                        data-bs-dismiss="modal">
                        Cancel
                    </button>

                    <button
                        type="button"
                        class="btn btn-primary"
                        id="saveEditRequestBtn">
                        <i class="fa-solid fa-floppy-disk"></i>
                        Save Changes
                    </button>

                </div>

            </div>
        </div>
    </div>
`;

const loadMyRequests = async () => {
    const container = document.getElementById('my-requests-container');

    if (!container) return;

    showLoadingState('my-requests-container');

    try {
        const data = await fetchMyRequests(manageFilters);

        const requests = data.items || [];
        const isAdmin = auth.getUser()?.role === 'admin';

        if (!requests.length) {
            container.innerHTML = `
                <div class="empty-state text-center py-5">

                    <i
                        class="fa-solid fa-inbox text-muted"
                        style="font-size:3rem">
                    </i>

                    <h4 class="text-muted mt-3">
                        You have no requests yet
                    </h4>

                    <p class="text-secondary">
                        When you submit help requests, they will appear here.
                    </p>

                    <a href="Create-Request.html" class="btn btn-primary mt-2">
                        <i class="fa-solid fa-plus"></i>
                        Create a Request
                    </a>

                </div>
            `;

            return;
        }

        container.innerHTML = `
            <div class="row g-3">

                ${requests.map(request => {
                    const description = request.description || '';
                    const id = escapeHtml(request.id);

                    const canEdit = ['pending', 'approved'].includes(request.status);

                    return `
                        <div class="col-12">

                            <div class="card shadow-sm">
                                <div class="card-body">

                                    <div class="d-flex justify-content-between
                                        align-items-start flex-wrap gap-2">

                                        <div class="flex-grow-1">

                                            <h5 class="card-title mb-1">
                                                ${escapeHtml(request.title)}
                                            </h5>

                                            <p class="card-text text-secondary mb-2">
                                                ${escapeHtml(description.substring(0, 160))}
                                                ${description.length > 160 ? '...' : ''}
                                            </p>

                                            <small class="text-muted">

                                                <i class="fa-solid fa-location-dot"></i>
                                                ${escapeHtml(request.region)}

                                                &bull;

                                                <i class="fa-solid fa-tag"></i>
                                                ${escapeHtml(request.category)}

                                                &bull;

                                                ${getUrgencyBadge(request.urgency)}

                                                &bull;

                                                <i class="fa-regular fa-clock"></i>
                                                ${dateText(request.createdAt)}

                                            </small>

                                            ${request.offers?.length ? `
                                                <div class="mt-1">
                                                    <small class="text-primary">
                                                        <i class="fa-solid fa-hand-holding-heart"></i>
                                                        ${request.offers.length} offer(s)
                                                    </small>
                                                </div>
                                            ` : ''}

                                        </div>

                                        <div>
                                            ${getStatusBadge(request.status)}
                                        </div>

                                    </div>

                                    <div class="mt-3 pt-3 border-top
                                        d-flex gap-2 flex-wrap">

                                        <a
                                            href="${detailLink(request.id)}"
                                            class="btn btn-sm btn-outline-primary">
                                            <i class="fa-solid fa-eye"></i>
                                            View
                                        </a>

                                        ${canEdit ? `
                                            <button
                                                class="btn btn-sm btn-outline-info edit-request-btn"
                                                data-id="${id}"
                                                data-title="${escapeHtml(request.title)}"
                                                data-category="${escapeHtml(request.category)}"
                                                data-region="${escapeHtml(request.region)}"
                                                data-description="${escapeHtml(description)}"
                                                data-urgency="${escapeHtml(request.urgency)}"
                                                data-phone="${escapeHtml(request.contactPhone || '')}">
                                                <i class="fa-solid fa-pen-to-square"></i>
                                                Edit
                                            </button>
                                        ` : ''}

                                        ${request.status === 'pending' ? `
                                            <button
                                                class="btn btn-sm btn-outline-danger delete-request-btn"
                                                data-id="${id}">
                                                <i class="fa-solid fa-trash"></i>
                                                Delete
                                            </button>
                                        ` : ''}

                                        ${isAdmin ? `
                                            <div class="dropdown">

                                                <button
                                                    class="btn btn-sm btn-outline-secondary dropdown-toggle"
                                                    type="button"
                                                    data-bs-toggle="dropdown">
                                                    <i class="fa-solid fa-shield-halved"></i>
                                                    Status
                                                </button>

                                                <ul class="dropdown-menu">

                                                    ${[
                                                        ['approved', 'Approve', 'success', 'fa-check'],
                                                        ['in_progress', 'In Progress', 'info', 'fa-spinner'],
                                                        ['completed', 'Complete', 'primary', 'fa-check-double'],
                                                        ['rejected', 'Reject', 'danger', 'fa-xmark'],
                                                        ['cancelled', 'Cancel', 'secondary', 'fa-ban']
                                                    ].filter(([status]) => status !== request.status)
                                                        .map(([status, label, color, icon]) => `
                                                            <li>
                                                                <a
                                                                    class="dropdown-item admin-status-action text-${color}"
                                                                    data-id="${id}"
                                                                    data-status="${status}"
                                                                    href="#">
                                                                    <i class="fa-solid ${icon}"></i>
                                                                    ${label}
                                                                </a>
                                                            </li>
                                                        `).join('')}

                                                </ul>

                                            </div>
                                        ` : ''}

                                    </div>

                                </div>
                            </div>

                        </div>
                    `;
                }).join('')}

            </div>

            ${editRequestModalHTML()}
        `;

        if (data.totalPages > 1) {
            const wrapper = document.createElement('div');

            wrapper.id = 'my-requests-pagination';

            container.appendChild(wrapper);

            renderManagePagination(data.page, data.totalPages);
        }

        // Delete
        $$('.delete-request-btn', container).forEach(button => {
            button.addEventListener('click', async () => {
                if (!confirm('Delete this pending request? This cannot be undone.')) {
                    return;
                }

                button.disabled = true;

                try {
                    await deleteRequest(button.dataset.id);

                    showNotification(
                        'Request deleted successfully.',
                        'success'
                    );

                    loadMyRequests();

                } catch (error) {
                    button.disabled = false;

                    showNotification(
                        error.message || 'Failed to delete request',
                        'danger'
                    );
                }
            });
        });

        // Admin status updates
        $$('.admin-status-action', container).forEach(button => {
            button.addEventListener('click', async event => {
                event.preventDefault();

                const { id, status } = button.dataset;

                if (
                    ['rejected', 'cancelled'].includes(status) &&
                    !confirm(`${status === 'rejected' ? 'Reject' : 'Cancel'} this request?`)
                ) {
                    return;
                }

                button.classList.add('disabled');

                try {
                    await updateRequestStatus(id, status);

                    showNotification(
                        `Request status updated to "${status}"`,
                        'success'
                    );

                    loadMyRequests();

                } catch (error) {
                    button.classList.remove('disabled');

                    showNotification(
                        error.message || 'Failed to update status',
                        'danger'
                    );
                }
            });
        });

        // Edit modal
        const modalElement = $('#editRequestModal', container);

        const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

        $$('.edit-request-btn', container).forEach(button => {
            button.addEventListener('click', () => {
                const fields = {
                    editRequestId: 'id',
                    editTitle: 'title',
                    editCategory: 'category',
                    editRegion: 'region',
                    editUrgency: 'urgency',
                    editPhone: 'phone',
                    editDescription: 'description'
                };

                Object.entries(fields).forEach(([field, key]) => {
                    document.getElementById(field).value = button.dataset[key];
                });

                $('#editFormError').classList.add('d-none');

                modal.show();
            });
        });

        // Save edit
        $('#saveEditRequestBtn')?.addEventListener('click', async buttonEvent => {
            const button = buttonEvent.currentTarget;

            const value = id => document.getElementById(id).value.trim();

            const title = value('editTitle');
            const description = value('editDescription');

            const errorBox = $('#editFormError');

            if (!title || !description) {
                errorBox.textContent = 'Title and Description cannot be empty.';
                errorBox.classList.remove('d-none');

                return;
            }

            const payload = {
                title,
                category: value('editCategory'),
                region: value('editRegion'),
                urgency: value('editUrgency'),
                contactPhone: value('editPhone') || null,
                description
            };

            setButtonLoading(button, 'Saving...');

            errorBox.classList.add('d-none');

            try {
                await updateRequest(value('editRequestId'), payload);

                showNotification(
                    'Request updated successfully.',
                    'success'
                );

                modal.hide();

                loadMyRequests();

            } catch (error) {
                restoreButton(button);

                errorBox.textContent = error.message || 'Failed to update request';
                errorBox.classList.remove('d-none');
            }
        });

    } catch (error) {
        showError(
            container,
            error.message || 'Failed to load your requests'
        );
    }
};

// ==========================================
// Admin Manage Requests
// ==========================================

let adminFilters = {
    page: 1,
    limit: 20,
    status: 'pending',
    urgency: '',
    search: ''
};

let adminRequestsData = [];

const initAdminManagePage = async () => {
    const container = document.getElementById('adminRequestsGrid');

    if (!container) return;

    if (
        !location.pathname.includes('Manage-Help-Requests-Dynamic') &&
        !location.pathname.includes('admin-manage')
    ) {
        return;
    }

    if (!auth.requireRole('admin')) return;

    const searchInput =
        document.getElementById('requestSearch') ||
        document.getElementById('adminSearchInput');

    const statusFilter =
        document.getElementById('requestStatusFilter');

    const urgencyFilter =
        document.getElementById('requestUrgencyFilter');

    const notification =
        document.getElementById('adminRequestNotification');

    // --------------------------------------
    // Helpers
    // --------------------------------------

    const getRequestId = request =>
        request.id ?? request.requestId;

    const getUserName = request =>
        request.user?.name ||
        request.user?.fullName ||
        request.userName ||
        request.name ||
        'Unknown User';

    const getRequestTitle = request =>
        request.title ||
        request.subject ||
        'Untitled Request';

    const getRequestCategory = request =>
        request.category?.name ||
        request.category ||
        'General';

    const getRequestDescription = request =>
        request.description ||
        request.details ||
        'No description provided.';

    const getRequestLocation = request =>
        request.location ||
        request.address ||
        request.region ||
        'Not specified';

    const getRequestDate = request =>
        request.createdAt ||
        request.created_at ||
        request.date ||
        null;

    const getRequestStatus = request =>
        String(request.status || 'pending').toLowerCase().trim();

    const getUrgency = request =>
        String(request.urgency || 'medium').toLowerCase().trim();

    const showAdminNotification = (message, type = 'success') => {
        if (!notification) return;

        notification.textContent = message;
        notification.className = `admin-notification ${type}`;

        setTimeout(() => {
            notification.className = 'admin-notification';
            notification.textContent = '';
        }, 3500);
    };

    const formatDate = date => {
        if (!date) return 'Date not available';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Date not available';
        }

        return parsedDate.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    // --------------------------------------
    // Status and Urgency
    // --------------------------------------

    const getStatusHTML = status => {
        const statusInfo = {
            pending: ['Pending', 'pending'],
            approved: ['Approved', 'approved'],
            in_progress: ['In Progress', 'in-progress'],
            completed: ['Completed', 'completed'],
            rejected: ['Rejected', 'rejected'],
            cancelled: ['Cancelled', 'cancelled']
        };

        const info = statusInfo[status] || [status, 'pending'];

        return `
            <span class="status-badge ${info[1]}">
                ${escapeHtml(info[0])}
            </span>
        `;
    };

    const getUrgencyHTML = urgency => {
        const labels = {
            low: 'Low Priority',
            medium: 'Medium Priority',
            high: 'High Priority',
            critical: 'Critical Priority'
        };

        const icons = {
            low: 'fa-arrow-down',
            medium: 'fa-minus',
            high: 'fa-arrow-up',
            critical: 'fa-fire'
        };

        const level = Object.prototype.hasOwnProperty.call(labels, urgency)
            ? urgency
            : 'medium';

        return `
            <span class="urgency-badge ${level}">
                <i class="fa-solid ${icons[level]}"></i>
                ${labels[level]}
            </span>
        `;
    };

    // --------------------------------------
    // Statistics
    // --------------------------------------

    const updateStatistics = () => {
        const counts = {
            total: adminRequestsData.length,
            pending: 0,
            approved: 0,
            completed: 0
        };

        adminRequestsData.forEach(request => {
            const status = getRequestStatus(request);

            if (Object.prototype.hasOwnProperty.call(counts, status)) {
                counts[status]++;
            }
        });

        const statisticsElements = {
            totalRequestsCount: counts.total,
            pendingRequestsCount: counts.pending,
            approvedRequestsCount: counts.approved,
            completedRequestsCount: counts.completed
        };

        Object.entries(statisticsElements).forEach(([id, value]) => {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = value;
            }
        });
    };

    // --------------------------------------
    // Actions
    // --------------------------------------

    const getActionsHTML = request => {
        const requestId = getRequestId(request);

        const id = escapeHtml(requestId);
        const status = getRequestStatus(request);

        let actions = `
            <button
                type="button"
                class="request-details-button"
                data-action="details"
                data-id="${id}">
                <i class="fa-regular fa-eye"></i>
                View Details
            </button>
        `;

        if (status === 'pending') {
            actions += `
                <button
                    type="button"
                    class="approve-request-button"
                    data-action="approve"
                    data-id="${id}">
                    <i class="fa-solid fa-check"></i>
                    Approve
                </button>

                <button
                    type="button"
                    class="reject-request-button"
                    data-action="reject"
                    data-id="${id}">
                    <i class="fa-solid fa-xmark"></i>
                    Reject
                </button>
            `;
        }

        if (status === 'approved') {
            actions += `
                <button
                    type="button"
                    class="progress-request-button"
                    data-action="progress"
                    data-id="${id}">
                    <i class="fa-solid fa-spinner"></i>
                    Start Progress
                </button>
            `;
        }

        if (status === 'in_progress') {
            actions += `
                <button
                    type="button"
                    class="complete-request-button"
                    data-action="complete"
                    data-id="${id}">
                    <i class="fa-solid fa-check-double"></i>
                    Complete
                </button>
            `;
        }

        return actions;
    };

    // --------------------------------------
    // Render Requests
    // --------------------------------------

    const renderRequests = () => {
        const searchTerm =
            searchInput?.value.trim().toLowerCase() || '';

        const selectedStatus =
            statusFilter?.value || 'all';

        const selectedUrgency =
            urgencyFilter?.value || 'all';

        const filteredRequests = adminRequestsData.filter(request => {
            const status = getRequestStatus(request);
            const urgency = getUrgency(request);

            const searchableText = [
                getRequestTitle(request),
                getRequestCategory(request),
                getUserName(request),
                getRequestDescription(request),
                getRequestLocation(request)
            ].join(' ').toLowerCase();

            const matchesSearch =
                searchableText.includes(searchTerm);

            const matchesStatus =
                selectedStatus === 'all' ||
                status === selectedStatus;

            const matchesUrgency =
                selectedUrgency === 'all' ||
                !selectedUrgency ||
                urgency === selectedUrgency;

            return matchesSearch && matchesStatus && matchesUrgency;
        });

        const resultsCount =
            document.getElementById('requestsResultsCount');

        if (resultsCount) {
            resultsCount.textContent =
                `${filteredRequests.length} request${filteredRequests.length !== 1 ? 's' : ''}`;
        }

        if (!filteredRequests.length) {
            container.innerHTML = `
                <div class="admin-empty-state">
                    <i class="fa-regular fa-folder-open"></i>

                    <h4>No Requests Found</h4>

                    <p>
                        There are no help requests matching your search or filter.
                    </p>
                </div>
            `;

            return;
        }

        container.innerHTML = filteredRequests.map(request => {
            const id = escapeHtml(getRequestId(request));
            const title = escapeHtml(getRequestTitle(request));
            const category = escapeHtml(getRequestCategory(request));
            const userName = escapeHtml(getUserName(request));
            const description = escapeHtml(getRequestDescription(request));
            const location = escapeHtml(getRequestLocation(request));
            const date = escapeHtml(formatDate(getRequestDate(request)));

            const urgency = getUrgency(request);
            const status = getRequestStatus(request);

            return `
                <article class="admin-request-card">

                    <div class="request-card-top">

                        <div class="request-card-title">
                            <h4>${title}</h4>
                            <span>Request #${id}</span>
                        </div>

                        ${getStatusHTML(status)}

                    </div>

                    <p class="request-card-description">
                        ${description}
                    </p>

                    <div class="request-card-meta">

                        <div class="request-meta-item">
                            <i class="fa-solid fa-user"></i>
                            <span>${userName}</span>
                        </div>

                        <div class="request-meta-item">
                            <i class="fa-solid fa-layer-group"></i>
                            <span>${category}</span>
                        </div>

                        <div class="request-meta-item">
                            <i class="fa-solid fa-location-dot"></i>
                            <span>${location}</span>
                        </div>

                        <div class="request-meta-item">
                            <i class="fa-regular fa-calendar"></i>
                            <span>${date}</span>
                        </div>

                        <div class="request-meta-item">
                            ${getUrgencyHTML(urgency)}
                        </div>

                    </div>

                    <div class="request-admin-actions">
                        ${getActionsHTML(request)}
                    </div>

                </article>
            `;
        }).join('');
    };

    // --------------------------------------
    // Normalize API Response
    // --------------------------------------

    const extractRequests = response => {
        if (Array.isArray(response)) {
            return response;
        }

        const possibleArrays = [
            response?.items,
            response?.requests,
            response?.data,
            response?.data?.items,
            response?.data?.requests,
            response?.data?.data,
            response?.results
        ];

        return possibleArrays.find(Array.isArray) || null;
    };

    // --------------------------------------
    // Load Admin Requests
    // --------------------------------------

    const loadAdminRequests = async () => {
        container.innerHTML = `
            <div class="requests-loading">
                <i class="fa-solid fa-spinner fa-spin"></i>
                <p>Loading help requests...</p>
            </div>
        `;

        try {
            const response = await fetchRequests({
                page: 1,
                limit: 100,
                status: 'all'
            });

            const requests = extractRequests(response);

            if (!requests) {
                console.error(
                    'Unexpected requests API response:',
                    response
                );

                throw new Error(
                    'The server returned an unexpected requests format.'
                );
            }

            adminRequestsData = requests;

            updateStatistics();
            renderRequests();

        } catch (error) {
            console.error('Failed to load admin requests:', error);

            container.innerHTML = `
                <div class="admin-empty-state">
                    <i class="fa-solid fa-triangle-exclamation"></i>

                    <h4>Unable to Load Requests</h4>

                    <p>
                        ${escapeHtml(error.message || 'Please check your connection and try again.')}
                    </p>

                    <button
                        type="button"
                        class="btn btn-outline-primary btn-sm"
                        id="retryAdminRequests">
                        <i class="fa-solid fa-rotate-right"></i>
                        Try Again
                    </button>
                </div>
            `;

            showAdminNotification(
                error.message || 'Failed to load help requests.',
                'error'
            );

            document.getElementById('retryAdminRequests')
                ?.addEventListener('click', loadAdminRequests);
        }
    };

    // --------------------------------------
    // Request Details Modal
    // --------------------------------------

    const openRequestDetails = request => {
        const modalElement = document.getElementById(
            'adminRequestDetailsModal'
        );

        const modalBody = document.getElementById(
            'adminRequestDetailsBody'
        );

        if (!modalElement || !modalBody) return;

        const fields = [
            ['Request ID', getRequestId(request)],
            ['Title', getRequestTitle(request)],
            ['Submitted By', getUserName(request)],
            ['Category', getRequestCategory(request)],
            ['Location', getRequestLocation(request)],
            ['Urgency', getUrgency(request)],
            ['Status', getRequestStatus(request)],
            ['Created At', formatDate(getRequestDate(request))]
        ];

        modalBody.innerHTML = `
            ${fields.map(([label, value]) => `
                <div class="request-detail-row">
                    <strong>${escapeHtml(label)}</strong>
                    <span>${escapeHtml(value)}</span>
                </div>
            `).join('')}

            <div class="request-detail-row">
                <strong>Description</strong>
                <p>${escapeHtml(getRequestDescription(request))}</p>
            </div>
        `;

        bootstrap.Modal.getOrCreateInstance(modalElement).show();
    };

    // --------------------------------------
    // Handle Request Actions
    // --------------------------------------

    const handleRequestAction = async (action, id, button) => {
        const statusMap = {
            approve: 'approved',
            reject: 'rejected',
            progress: 'in_progress',
            complete: 'completed'
        };

        const newStatus = statusMap[action];

        if (!newStatus) return;

        const request = adminRequestsData.find(
            item => String(getRequestId(item)) === String(id)
        );

        if (!request) return;

        const messages = {
            approve: 'Are you sure you want to approve this request?',
            reject: 'Are you sure you want to reject this request?',
            progress: 'Start working on this request?',
            complete: 'Mark this request as completed?'
        };

        if (!confirm(messages[action])) return;

        try {
            setButtonLoading(button, 'Updating...');

            await updateRequestStatus(id, newStatus);

            // Update the local status without changing other request data.
            request.status = newStatus;

            updateStatistics();
            renderRequests();

            showAdminNotification(
                `Request successfully ${
                    action === 'approve'
                        ? 'approved'
                        : action === 'reject'
                            ? 'rejected'
                            : action === 'progress'
                                ? 'moved to in progress'
                                : 'completed'
                }.`,
                'success'
            );

        } catch (error) {
            console.error(
                'Failed to update request status:',
                error
            );

            restoreButton(button);

            showAdminNotification(
                error.message || 'Failed to update request status.',
                'error'
            );
        }
    };

    // --------------------------------------
    // Event Listeners
    // --------------------------------------

    container.addEventListener('click', async event => {
        const button = event.target.closest('[data-action]');

        if (!button || !container.contains(button)) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (action === 'details') {
            const request = adminRequestsData.find(
                item => String(getRequestId(item)) === String(id)
            );

            if (request) {
                openRequestDetails(request);
            }

            return;
        }

        await handleRequestAction(action, id, button);
    });

    searchInput?.addEventListener('input', renderRequests);

    statusFilter?.addEventListener('change', renderRequests);

    urgencyFilter?.addEventListener('change', renderRequests);

    await loadAdminRequests();
};

// ==========================================
// Initialization
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    const path = location.pathname;

    if (path.includes('Browse-Requests')) {
        initBrowseRequestsPage();
    } else if (path.includes('Create-Request')) {
        initCreateRequestPage();
    } else if (path.includes('Request-Details')) {
        initRequestDetailsPage();
    } else if (path.includes('users-manage')) {
        initManageRequestsPage();
    } else if (
        path.includes('Manage-Help-Requests-Dynamic') ||
        path.includes('admin-manage')
    ) {
        initAdminManagePage();
    }
});

// ==========================================
// Public API
// ==========================================

window.RequestsAPI = {
    fetchRequests,
    fetchMyRequests,
    fetchRequestById,
    createRequest,
    updateRequest,
    deleteRequest,
    updateRequestStatus,
    createOffer,
    updateOfferStatus,
    showNotification,
    escapeHtml
};