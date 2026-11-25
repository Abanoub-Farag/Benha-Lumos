/**
 * Lumos Requests Module - Frontend JavaScript
 * Uses shared api.js and auth.js
 */

// ==========================================
// Helpers & Utilities
// ==========================================

const PLACEHOLDER_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'%3E%3Crect width='100%25' height='100%25' fill='%23e2e8f0'/%3E%3Ctext x='50%25' y='50%25' fill='%2364748b' font-family='sans-serif' font-size='16' text-anchor='middle' dominant-baseline='middle'%3EHelp Request%3C/text%3E%3C/svg%3E";

/**
 * XSS prevention helper
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Notification / Alert banner
 */
const showNotification = (message, type = 'info') => {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
  alertDiv.setAttribute('role', 'alert');
  alertDiv.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
  `;

  const container = document.getElementById('notification-container') || document.body;
  container.insertAdjacentElement('afterbegin', alertDiv);

  setTimeout(() => {
    alertDiv.remove();
  }, 5000);
};

// ==========================================
// API Calls (using shared apiFetch)
// ==========================================

const fetchRequests = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.page) params.append('page', filters.page);
  if (filters.limit) params.append('limit', filters.limit);
  if (filters.search) params.append('search', filters.search);
  if (filters.status) params.append('status', filters.status);
  if (filters.urgency) params.append('urgency', filters.urgency);
  if (filters.category && filters.category !== 'all') params.append('category', filters.category);
  if (filters.region) params.append('region', filters.region);
  if (filters.userId) params.append('userId', filters.userId);

  const query = params.toString() ? `?${params.toString()}` : '';
  const result = await apiFetch(`/requests${query}`);
  return result.data || { items: [], page: 1, limit: 12, total: 0, totalPages: 1 };
};

const fetchMyRequests = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.page) params.append('page', filters.page);
  if (filters.limit) params.append('limit', filters.limit);
  if (filters.search) params.append('search', filters.search);
  if (filters.status) params.append('status', filters.status);
  if (filters.urgency) params.append('urgency', filters.urgency);
  if (filters.category && filters.category !== 'all') params.append('category', filters.category);
  if (filters.region) params.append('region', filters.region);

  const query = params.toString() ? `?${params.toString()}` : '';
  const result = await apiFetch(`/requests/mine${query}`);
  return result.data || { items: [], page: 1, limit: 12, total: 0, totalPages: 1 };
};

const fetchRequestById = async (id) => {
  const result = await apiFetch(`/requests/${id}`);
  return result.data;
};

const createRequest = async (requestData) => {
  const result = await apiFetch('/requests', {
    method: 'POST',
    body: requestData
  });
  return result.data;
};

const updateRequest = async (id, updateData) => {
  const result = await apiFetch(`/requests/${id}`, {
    method: 'PUT',
    body: updateData
  });
  return result.data;
};

const deleteRequest = async (id) => {
  await apiFetch(`/requests/${id}`, {
    method: 'DELETE'
  });
  return true;
};

const updateRequestStatus = async (id, status) => {
  const result = await apiFetch(`/requests/${id}/status`, {
    method: 'PATCH',
    body: { status }
  });
  return result.data;
};

const createOffer = async (requestId, message) => {
  const result = await apiFetch(`/requests/${requestId}/offers`, {
    method: 'POST',
    body: { message: message || null }
  });
  return result.data;
};

const updateOfferStatus = async (offerId, status) => {
  const result = await apiFetch(`/requests/offers/${offerId}`, {
    method: 'PATCH',
    body: { status }
  });
  return result.data;
};

// ==========================================
// UI Badges & Formatting
// ==========================================

const getStatusBadge = (status) => {
  const statusConfig = {
    'pending':     { icon: 'fa-regular fa-clock',        label: 'Pending',     className: 'pending' },
    'approved':    { icon: 'fa-solid fa-circle-check',   label: 'Approved',    className: 'approved' },
    'in_progress': { icon: 'fa-solid fa-spinner',        label: 'In Progress', className: 'in-progress' },
    'completed':   { icon: 'fa-solid fa-check-double',   label: 'Completed',   className: 'completed' },
    'rejected':    { icon: 'fa-solid fa-circle-xmark',   label: 'Rejected',    className: 'rejected' },
    'cancelled':   { icon: 'fa-solid fa-ban',            label: 'Cancelled',   className: 'cancelled' }
  };

  const config = statusConfig[status] || statusConfig['pending'];
  return `<span class="status-badge ${config.className}">
    <i class="${config.icon}"></i> ${escapeHtml(config.label)}
  </span>`;
};

const getUrgencyBadge = (urgency) => {
  const urgencyConfig = {
    'low':      { icon: 'fa-solid fa-circle text-success', label: 'Low' },
    'medium':   { icon: 'fa-solid fa-circle text-warning', label: 'Medium' },
    'high':     { icon: 'fa-solid fa-circle text-danger',  label: 'High' },
    'critical': { icon: 'fa-solid fa-fire text-danger',    label: 'Critical' }
  };

  const config = urgencyConfig[urgency] || urgencyConfig['medium'];
  return `<span class="urgency-badge">
    <i class="${config.icon}"></i> ${escapeHtml(config.label)}
  </span>`;
};

const showLoadingState = (containerId = 'requests-grid') => {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = `
    <div class="col-12 text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="text-muted mt-3">Loading requests...</p>
    </div>
  `;
};

// ==========================================
// Browse Requests Page
// ==========================================

let browseFilters = {
  page: 1,
  limit: 12,
  category: 'all',
  urgency: '',
  status: '',
  search: ''
};

const createRequestCard = (request) => {
  const createdDate = new Date(request.createdAt).toLocaleDateString();
  const userName = request.user?.name || 'Anonymous';
  const userInitials = userName.split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase() || 'U';
  const shortDesc = request.description.length > 120
    ? escapeHtml(request.description.substring(0, 120)) + '...'
    : escapeHtml(request.description);

  return `
    <article class="request-card">
      <div class="card-media">
        <img src="${PLACEHOLDER_SVG}" alt="${escapeHtml(request.title)}" class="w-100 h-100 object-fit-cover">
        <span class="card-user-badge" title="${escapeHtml(userName)}">@${escapeHtml(userInitials.toLowerCase())}</span>
      </div>

      <div class="card-body">
        <div class="card-tags">
          ${getStatusBadge(request.status)}
          <span class="category-tag">${escapeHtml(request.category)}</span>
        </div>

        <h3 class="card-title">${escapeHtml(request.title)}</h3>

        <p class="card-location">
          <i class="fa-solid fa-location-dot"></i> ${escapeHtml(request.region)}, Egypt
        </p>

        <p class="card-desc">${shortDesc}</p>

        <div class="card-meta">
          <small class="text-muted">
            <i class="fa-solid fa-calendar"></i> ${escapeHtml(createdDate)}
          </small>
          <small class="text-muted ms-2">
            ${getUrgencyBadge(request.urgency)}
          </small>
        </div>

        <a href="Request-Details.html?id=${encodeURIComponent(request.id)}" class="card-btn">
          <span>View Details</span>
          <i class="fa-solid fa-arrow-right"></i>
        </a>
      </div>
    </article>
  `;
};

const renderRequestsGrid = (requests, containerId = 'requests-grid') => {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!requests || requests.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="empty-state">
          <i class="fa-solid fa-inbox" style="font-size: 3rem; color: var(--text-secondary); margin-bottom: 1rem;"></i>
          <h4 class="text-muted">No requests found</h4>
          <p class="text-secondary">Try adjusting your filters or search terms.</p>
          <a href="Create-Request.html" class="btn btn-primary mt-3">
            <i class="fa-solid fa-plus"></i> Create Request
          </a>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = requests.map(request => createRequestCard(request)).join('');
};

const renderPagination = (page, totalPages, containerId, onPageChange) => {
  let paginationContainer = document.getElementById('requests-pagination');
  if (!paginationContainer) {
    paginationContainer = document.createElement('div');
    paginationContainer.id = 'requests-pagination';
    paginationContainer.className = 'd-flex justify-content-center my-4';
    const refEl = document.getElementById(containerId);
    if (refEl) refEl.insertAdjacentElement('afterend', paginationContainer);
  }

  if (totalPages <= 1) {
    paginationContainer.innerHTML = '';
    return;
  }

  // Clamp visible page buttons to avoid huge pagination bars
  const maxVisible = 7;
  let startPage = Math.max(1, page - Math.floor(maxVisible / 2));
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);
  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  let html = `<nav aria-label="Page navigation"><ul class="pagination pagination-sm mb-0">`;
  html += `<li class="page-item ${page <= 1 ? 'disabled' : ''}">
    <button class="page-link" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>&laquo; Prev</button>
  </li>`;

  if (startPage > 1) {
    html += `<li class="page-item"><button class="page-link" data-page="1">1</button></li>`;
    if (startPage > 2) html += `<li class="page-item disabled"><span class="page-link">&hellip;</span></li>`;
  }

  for (let i = startPage; i <= endPage; i++) {
    html += `<li class="page-item ${i === page ? 'active' : ''}">
      <button class="page-link" data-page="${i}">${i}</button>
    </li>`;
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1) html += `<li class="page-item disabled"><span class="page-link">&hellip;</span></li>`;
    html += `<li class="page-item"><button class="page-link" data-page="${totalPages}">${totalPages}</button></li>`;
  }

  html += `<li class="page-item ${page >= totalPages ? 'disabled' : ''}">
    <button class="page-link" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>Next &raquo;</button>
  </li></ul></nav>`;

  paginationContainer.innerHTML = html;

  paginationContainer.querySelectorAll('.page-link:not([disabled])').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const newPage = parseInt(btn.dataset.page, 10);
      if (newPage && newPage !== page && newPage >= 1 && newPage <= totalPages) {
        onPageChange(newPage);
      }
    });
  });
};

const loadBrowseRequests = async () => {
  showLoadingState();
  try {
    const data = await fetchRequests(browseFilters);
    renderRequestsGrid(data.items);
    renderPagination(data.page, data.totalPages, 'requests-grid', (newPage) => {
      browseFilters.page = newPage;
      loadBrowseRequests();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  } catch (err) {
    const container = document.getElementById('requests-grid');
    if (container) {
      const needsLogin = err.status === 401;
      container.innerHTML = `
        <div class="col-12">
          <div class="alert ${needsLogin ? 'alert-warning' : 'alert-danger'} d-flex align-items-center justify-content-between flex-wrap gap-3">
            <span><i class="fa-solid ${needsLogin ? 'fa-lock' : 'fa-triangle-exclamation'} me-2"></i>${escapeHtml(needsLogin ? 'Sign in to browse community requests.' : (err.message || 'Failed to load requests'))}</span>
            ${needsLogin ? '<a class="btn btn-primary btn-sm" href="../public pages/lumos-login.html">Sign in</a>' : ''}
          </div>
        </div>
      `;
    }
    if (err.status !== 401) showNotification(err.message || 'Failed to load requests', 'danger');
  }
};

const initBrowseRequestsPage = async () => {
  const container = document.getElementById('requests-grid');
  if (!container) return;

      const isAdmin = auth.getUser()?.role === 'admin';
  const statusFilter = document.getElementById('statusFilter');

  if (statusFilter) {
    if (isAdmin) {
      // Admin can filter by all statuses
      statusFilter.innerHTML = `
        <option value="">All Statuses</option>
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="in_progress">In Progress</option>
        <option value="completed">Completed</option>
        <option value="rejected">Rejected</option>
        <option value="cancelled">Cancelled</option>
      `;
    } else {
      // Non-admins only see approved; remove the filter control — backend enforces this anyway
      if (statusFilter.closest('.filter-controls')) statusFilter.closest('.filter-controls').style.display = 'none';
      else statusFilter.style.display = 'none';
      browseFilters.status = '';  // Let backend default to approved for non-admins
    }
  }

  if (!auth.isAuthenticated()) {
    const grid = document.getElementById('requests-grid');
    if (grid) grid.innerHTML = '<div class="col-12"><div class="alert alert-warning d-flex align-items-center justify-content-between flex-wrap gap-3"><span><i class="fa-solid fa-lock me-2"></i>Sign in to browse community requests and offer help.</span><a class="btn btn-primary btn-sm" href="../public pages/lumos-login.html">Sign in</a></div></div>';
    return;
  }

  // Category filter chips
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      browseFilters.category = chip.dataset.filter || 'all';
      browseFilters.page = 1;
      loadBrowseRequests();
    });
  });

  // Urgency filter
  const urgencyFilter = document.getElementById('urgencyFilter');
  if (urgencyFilter) {
    urgencyFilter.addEventListener('change', () => {
      browseFilters.urgency = urgencyFilter.value;
      browseFilters.page = 1;
      loadBrowseRequests();
    });
  }

  // Status filter (admin only shown)
  if (statusFilter && isAdmin) {
    statusFilter.addEventListener('change', () => {
      browseFilters.status = statusFilter.value;
      browseFilters.page = 1;
      loadBrowseRequests();
    });
  }

  // Debounced server-side search
  const searchInput = document.querySelector('.donation-search input');
  if (searchInput) {
    let searchTimeout = null;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        browseFilters.search = e.target.value.trim();
        browseFilters.page = 1;
        loadBrowseRequests();
      }, 350);
    });
  }

  loadBrowseRequests();
};

// ==========================================
// Create Request Page
// ==========================================

const initCreateRequestPage = () => {
  const form = document.querySelector('.form-card');
  if (!form) return;

  if (!auth.requireAuth()) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const requestData = {
      title: formData.get('title')?.trim(),
      category: formData.get('category'),
      region: formData.get('region'),
      description: formData.get('description')?.trim(),
      urgency: formData.get('urgency') || 'medium',
      contactPhone: formData.get('contact_phone')?.trim() || null
    };

    // Client-side validation
    if (!requestData.title) {
      showNotification('Title is required.', 'danger');
      return;
    }
    if (!requestData.category) {
      showNotification('Please select a category.', 'danger');
      return;
    }
    if (!requestData.region) {
      showNotification('Please select a region.', 'danger');
      return;
    }
    if (!requestData.description) {
      showNotification('Description is required.', 'danger');
      return;
    }

    const submitBtn = form.querySelector('.submit-btn') || form.querySelector('button[type="submit"]');
    const originalContent = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status"></span>Creating...';
    }

    try {
      await createRequest(requestData);
      showNotification('Request created successfully! Waiting for admin approval.', 'success');
      setTimeout(() => {
        window.location.href = 'Manage-Help-Requests-Dynamic.html';
      }, 1500);
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalContent;
      }
      if (err.errors && Array.isArray(err.errors)) {
        const errorMessages = err.errors.map(e => e.message).join(' | ');
        showNotification(errorMessages, 'danger');
      } else {
        showNotification(err.message || 'Failed to create request', 'danger');
      }
    }
  });
};

// ==========================================
// Request Details Page
// ==========================================

const initRequestDetailsPage = async () => {
  const detailContainer = document.getElementById('request-detail');
  if (!detailContainer) return;

  const params = new URLSearchParams(window.location.search);
  const requestId = params.get('id');

  // Handle missing ?id= gracefully
  if (!requestId || !requestId.trim()) {
    detailContainer.innerHTML = `
      <div class="alert alert-warning d-flex align-items-center gap-2" role="alert">
        <i class="fa-solid fa-exclamation-triangle"></i>
        <div>No request ID specified. <a href="Browse-Requests.html" class="alert-link">Browse all requests</a>.</div>
      </div>
    `;
    return;
  }

  showLoadingState('request-detail');

  let request;
  try {
    request = await fetchRequestById(requestId);
  } catch (err) {
    detailContainer.innerHTML = `
      <div class="alert alert-danger d-flex align-items-center gap-2" role="alert">
        <i class="fa-solid fa-circle-xmark"></i>
        <div>
          <strong>${escapeHtml(err.message || 'Failed to load request')}</strong>
          <div class="mt-2"><a href="Browse-Requests.html" class="btn btn-sm btn-outline-danger">Back to Requests</a></div>
        </div>
      </div>
    `;
    return;
  }

  if (!request) {
    detailContainer.innerHTML = `
      <div class="alert alert-warning" role="alert">
        <i class="fa-solid fa-exclamation-triangle"></i>
        Request not found or is no longer available.
        <div class="mt-2"><a href="Browse-Requests.html" class="btn btn-sm btn-outline-warning">Browse Requests</a></div>
      </div>
    `;
    return;
  }

  const currentUser = auth.getUser();
  const isOwner = currentUser && request.userId === currentUser.id;
  const isAdmin = currentUser && currentUser.role === 'admin';
  const createdDate = new Date(request.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Can user offer help? Must be approved, authenticated, not the owner
  const canOffer = request.status === 'approved' && currentUser && !isOwner;

  detailContainer.innerHTML = `
    <div class="request-detail-hero">
      <img src="${PLACEHOLDER_SVG}" alt="${escapeHtml(request.title)}" class="detail-image w-100" style="max-height: 320px; object-fit: cover; border-radius: 12px;">
    </div>

    <div class="request-detail-content mt-4">
      <div class="detail-header d-flex justify-content-between align-items-start mb-3 flex-wrap gap-2">
        <div>
          <h1 class="detail-title mb-1">${escapeHtml(request.title)}</h1>
          <p class="detail-meta text-muted">
            <i class="fa-solid fa-user"></i> Posted by ${escapeHtml(request.user?.name || 'Community Member')}
            <span class="ms-3"><i class="fa-solid fa-calendar"></i> ${escapeHtml(createdDate)}</span>
          </p>
        </div>
        <div class="detail-badges d-flex gap-2 flex-wrap">
          ${getStatusBadge(request.status)}
          ${getUrgencyBadge(request.urgency)}
        </div>
      </div>

      <div class="detail-info-grid row g-3 mb-4">
        <div class="col-6 col-md-3">
          <div class="p-3 border rounded h-100">
            <span class="text-muted d-block small">Category</span>
            <strong>${escapeHtml(request.category)}</strong>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 border rounded h-100">
            <span class="text-muted d-block small">Location</span>
            <strong>${escapeHtml(request.region)}, Egypt</strong>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 border rounded h-100">
            <span class="text-muted d-block small">Contact</span>
            <strong>${request.contactPhone ? escapeHtml(request.contactPhone) : '<span class="text-muted fst-italic">Hidden</span>'}</strong>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 border rounded h-100">
            <span class="text-muted d-block small">Offers</span>
            <strong>${(request.offers || []).length} offer${(request.offers || []).length !== 1 ? 's' : ''}</strong>
          </div>
        </div>
      </div>

      <div class="detail-section mb-4">
        <h3>Description</h3>
        <p class="detail-description text-secondary" style="white-space: pre-line;">${escapeHtml(request.description)}</p>
      </div>

      <!-- Offers section (owner + admin only) -->
      <div id="offers-container"></div>

      <!-- Admin status control -->
      ${isAdmin && !['completed', 'rejected', 'cancelled'].includes(request.status) ? `
        <div class="detail-section mb-4 p-3 border rounded bg-light">
          <h5 class="mb-3"><i class="fa-solid fa-shield-halved text-primary"></i> Admin Actions</h5>
          <div class="d-flex gap-2 flex-wrap">
            ${request.status !== 'approved' ? `<button class="btn btn-sm btn-success admin-status-btn" data-status="approved"><i class="fa-solid fa-check"></i> Approve</button>` : ''}
            ${request.status !== 'in_progress' ? `<button class="btn btn-sm btn-info text-white admin-status-btn" data-status="in_progress"><i class="fa-solid fa-spinner"></i> In Progress</button>` : ''}
            ${request.status !== 'completed' ? `<button class="btn btn-sm btn-primary admin-status-btn" data-status="completed"><i class="fa-solid fa-check-double"></i> Complete</button>` : ''}
            <button class="btn btn-sm btn-danger admin-status-btn" data-status="rejected"><i class="fa-solid fa-xmark"></i> Reject</button>
            <button class="btn btn-sm btn-secondary admin-status-btn" data-status="cancelled"><i class="fa-solid fa-ban"></i> Cancel</button>
          </div>
        </div>
      ` : ''}

      <div class="detail-actions d-flex gap-3 mt-4 flex-wrap">
        <a href="Browse-Requests.html" class="btn btn-outline-secondary">
          <i class="fa-solid fa-arrow-left"></i> Back to Requests
        </a>
        ${isOwner && ['pending', 'approved'].includes(request.status) ? `
          <button class="btn btn-outline-info" id="edit-own-request-btn">
            <i class="fa-solid fa-pen-to-square"></i> Edit Request
          </button>
        ` : ''}
        ${isOwner && request.status === 'pending' ? `
          <button class="btn btn-outline-danger" id="delete-own-request-btn">
            <i class="fa-solid fa-trash"></i> Delete Request
          </button>
        ` : ''}
        ${canOffer ? `
          <button class="btn btn-primary" id="open-offer-modal-btn">
            <i class="fa-solid fa-hand-holding-heart"></i> I Can Help
          </button>
        ` : ''}
        ${!currentUser && request.status === 'approved' ? `
          <a href="../public pages/lumos-login.html?next=${encodeURIComponent(window.location.href)}" class="btn btn-primary">
            <i class="fa-solid fa-hand-holding-heart"></i> Login to Help
          </a>
        ` : ''}
      </div>
    </div>

    <!-- Offer Modal -->
    <div class="modal fade" id="offerModal" tabindex="-1" aria-labelledby="offerModalLabel" aria-hidden="true">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="offerModalLabel"><i class="fa-solid fa-hand-holding-heart text-primary me-2"></i>Offer Assistance</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <p class="text-muted small">Let the requester know how you can help fulfill this request.</p>
            <div id="offer-modal-error" class="alert alert-danger d-none"></div>
            <div class="mb-3">
              <label for="offerMessage" class="form-label">Message <span class="text-muted">(optional)</span></label>
              <textarea class="form-control" id="offerMessage" rows="3" placeholder="I have the requested items and can deliver them..." maxlength="500"></textarea>
              <div class="form-text">Max 500 characters.</div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-primary" id="submit-offer-btn">
              <i class="fa-solid fa-paper-plane"></i> Send Offer
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Request Modal (owner) -->
    <div class="modal fade" id="editOwnRequestModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Edit Help Request</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <form id="editOwnRequestForm">
              <div class="mb-3">
                <label class="form-label">Title <span class="text-danger">*</span></label>
                <input type="text" class="form-control" id="editOwnTitle" value="${escapeHtml(request.title)}" required>
              </div>
              <div class="row">
                <div class="col-md-6 mb-3">
                  <label class="form-label">Category <span class="text-danger">*</span></label>
                  <select class="form-select" id="editOwnCategory" required>
                    <option value="Education" ${request.category === 'Education' ? 'selected' : ''}>Education</option>
                    <option value="Food &amp; Essentials" ${request.category === 'Food & Essentials' ? 'selected' : ''}>Food &amp; Essentials</option>
                    <option value="Clothing" ${request.category === 'Clothing' ? 'selected' : ''}>Clothing</option>
                    <option value="Medical &amp; Healthcare" ${request.category === 'Medical & Healthcare' ? 'selected' : ''}>Medical &amp; Healthcare</option>
                    <option value="Shelter &amp; Bedding" ${request.category === 'Shelter & Bedding' ? 'selected' : ''}>Shelter &amp; Bedding</option>
                    <option value="Other" ${request.category === 'Other' ? 'selected' : ''}>Other</option>
                  </select>
                </div>
                <div class="col-md-6 mb-3">
                  <label class="form-label">Region <span class="text-danger">*</span></label>
                  <select class="form-select" id="editOwnRegion" required>
                    <option value="Alexandria" ${request.region === 'Alexandria' ? 'selected' : ''}>Alexandria</option>
                    <option value="Cairo" ${request.region === 'Cairo' ? 'selected' : ''}>Cairo</option>
                    <option value="Giza" ${request.region === 'Giza' ? 'selected' : ''}>Giza</option>
                    <option value="Fayoum" ${request.region === 'Fayoum' ? 'selected' : ''}>Fayoum</option>
                    <option value="Aswan" ${request.region === 'Aswan' ? 'selected' : ''}>Aswan</option>
                    <option value="Luxor" ${request.region === 'Luxor' ? 'selected' : ''}>Luxor</option>
                    <option value="Port Said" ${request.region === 'Port Said' ? 'selected' : ''}>Port Said</option>
                    <option value="Suez" ${request.region === 'Suez' ? 'selected' : ''}>Suez</option>
                    <option value="Other Region" ${request.region === 'Other Region' ? 'selected' : ''}>Other Region</option>
                  </select>
                </div>
              </div>
              <div class="row">
                <div class="col-md-6 mb-3">
                  <label class="form-label">Urgency</label>
                  <select class="form-select" id="editOwnUrgency">
                    <option value="low" ${request.urgency === 'low' ? 'selected' : ''}>Low</option>
                    <option value="medium" ${request.urgency === 'medium' ? 'selected' : ''}>Medium</option>
                    <option value="high" ${request.urgency === 'high' ? 'selected' : ''}>High</option>
                    <option value="critical" ${request.urgency === 'critical' ? 'selected' : ''}>Critical</option>
                  </select>
                </div>
                <div class="col-md-6 mb-3">
                  <label class="form-label">Contact Phone</label>
                  <input type="tel" class="form-control" id="editOwnPhone" value="${escapeHtml(request.contactPhone || '')}">
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Description <span class="text-danger">*</span></label>
                <textarea class="form-control" id="editOwnDescription" rows="4" required>${escapeHtml(request.description)}</textarea>
              </div>
              <div id="edit-own-error" class="alert alert-danger d-none"></div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-primary" id="saveOwnRequestBtn">
              <i class="fa-solid fa-floppy-disk"></i> Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  // ---- Offers section (owner + admin only) ----
  if (isOwner || isAdmin) {
    const offersContainer = document.getElementById('offers-container');
    const offers = request.offers || [];
    let offersHtml = `
      <div class="detail-section border-top pt-4 mb-4">
        <h3>Help Offers <span class="badge bg-secondary">${offers.length}</span></h3>
    `;

    if (offers.length === 0) {
      offersHtml += `<p class="text-muted">No offers submitted yet.</p>`;
    } else {
      offersHtml += `<div class="list-group mt-3">`;
      offers.forEach(offer => {
        const offerDate = new Date(offer.createdAt).toLocaleDateString();
        const statusClass = offer.status === 'accepted' ? 'success' : offer.status === 'declined' ? 'danger' : 'warning';
        offersHtml += `
          <div class="list-group-item" id="offer-item-${offer.id}">
            <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
              <div class="flex-grow-1">
                <div class="fw-bold">${escapeHtml(offer.user?.name || 'Community Member')}</div>
                <p class="mb-1 text-muted">${offer.message ? `"${escapeHtml(offer.message)}"` : '<em>No message attached</em>'}</p>
                <small class="text-secondary"><i class="fa-regular fa-clock"></i> ${escapeHtml(offerDate)}</small>
              </div>
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <span class="badge bg-${statusClass}">${escapeHtml(offer.status)}</span>
                ${isOwner && offer.status === 'pending' ? `
                  <button class="btn btn-sm btn-success offer-action-btn" data-offer-id="${offer.id}" data-status="accepted">
                    <i class="fa-solid fa-check"></i> Accept
                  </button>
                  <button class="btn btn-sm btn-outline-danger offer-action-btn" data-offer-id="${offer.id}" data-status="declined">
                    <i class="fa-solid fa-xmark"></i> Decline
                  </button>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      });
      offersHtml += `</div>`;
    }
    offersHtml += `</div>`;
    offersContainer.innerHTML = offersHtml;

    // Offer accept/decline handlers
    offersContainer.querySelectorAll('.offer-action-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const offerId = btn.dataset.offerId;
        const newStatus = btn.dataset.status;
        const item = document.getElementById(`offer-item-${offerId}`);
        btn.disabled = true;
        try {
          await updateOfferStatus(offerId, newStatus);
          showNotification(`Offer ${newStatus} successfully`, 'success');
          // Refresh the page section
          setTimeout(() => initRequestDetailsPage(), 600);
        } catch (err) {
          btn.disabled = false;
          showNotification(err.message || 'Failed to update offer', 'danger');
        }
      });
    });
  }

  // ---- Admin status buttons ----
  detailContainer.querySelectorAll('.admin-status-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const newStatus = btn.dataset.status;
      if (['rejected', 'cancelled'].includes(newStatus)) {
        if (!confirm(`Are you sure you want to ${newStatus === 'rejected' ? 'reject' : 'cancel'} this request?`)) return;
      }
      btn.disabled = true;
      const originalHtml = btn.innerHTML;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
      try {
        await updateRequestStatus(requestId, newStatus);
        showNotification(`Request status updated to "${newStatus}"`, 'success');
        setTimeout(() => initRequestDetailsPage(), 600);
      } catch (err) {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
        showNotification(err.message || 'Failed to update status', 'danger');
      }
    });
  });

  // ---- Offer modal ----
  const openOfferBtn = document.getElementById('open-offer-modal-btn');
  if (openOfferBtn) {
    openOfferBtn.addEventListener('click', () => {
      if (!auth.requireAuth()) return;
      const modalEl = document.getElementById('offerModal');
      const bsModal = new bootstrap.Modal(modalEl);
      bsModal.show();
    });
  }

  const submitOfferBtn = document.getElementById('submit-offer-btn');
  if (submitOfferBtn) {
    submitOfferBtn.addEventListener('click', async () => {
      const message = document.getElementById('offerMessage')?.value?.trim();
      const errBox = document.getElementById('offer-modal-error');
      errBox.classList.add('d-none');
      submitOfferBtn.disabled = true;
      submitOfferBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Sending...';

      try {
        await createOffer(requestId, message || null);
        showNotification('Offer submitted! Thank you for helping.', 'success');
        const modalEl = document.getElementById('offerModal');
        const bsModal = bootstrap.Modal.getInstance(modalEl);
        if (bsModal) bsModal.hide();
        setTimeout(() => initRequestDetailsPage(), 600);
      } catch (err) {
        submitOfferBtn.disabled = false;
        submitOfferBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Send Offer';
        errBox.textContent = err.message || 'Failed to submit offer';
        errBox.classList.remove('d-none');
      }
    });
  }

  // ---- Edit own request modal ----
  const editOwnBtn = document.getElementById('edit-own-request-btn');
  if (editOwnBtn) {
    const editModalEl = document.getElementById('editOwnRequestModal');
    const editModal = new bootstrap.Modal(editModalEl);
    editOwnBtn.addEventListener('click', () => editModal.show());

    const saveBtn = document.getElementById('saveOwnRequestBtn');
    const errBox = document.getElementById('edit-own-error');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        const payload = {
          title: document.getElementById('editOwnTitle').value.trim(),
          category: document.getElementById('editOwnCategory').value,
          region: document.getElementById('editOwnRegion').value,
          urgency: document.getElementById('editOwnUrgency').value,
          contactPhone: document.getElementById('editOwnPhone').value.trim() || null,
          description: document.getElementById('editOwnDescription').value.trim()
        };

        if (!payload.title || !payload.description) {
          errBox.textContent = 'Title and Description are required.';
          errBox.classList.remove('d-none');
          return;
        }

        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Saving...';
        errBox.classList.add('d-none');

        try {
          await updateRequest(requestId, payload);
          showNotification('Request updated successfully', 'success');
          editModal.hide();
          setTimeout(() => initRequestDetailsPage(), 600);
        } catch (err) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';
          errBox.textContent = err.message || 'Failed to update request';
          errBox.classList.remove('d-none');
        }
      });
    }
  }

  // ---- Delete own request button ----
  const deleteOwnBtn = document.getElementById('delete-own-request-btn');
  if (deleteOwnBtn) {
    deleteOwnBtn.addEventListener('click', async () => {
      if (!confirm('Are you sure you want to delete this request? This cannot be undone.')) return;
      deleteOwnBtn.disabled = true;
      try {
        await deleteRequest(requestId);
        showNotification('Request deleted.', 'success');
        setTimeout(() => { window.location.href = 'Manage-Help-Requests-Dynamic.html'; }, 1000);
      } catch (err) {
        deleteOwnBtn.disabled = false;
        showNotification(err.message || 'Failed to delete request', 'danger');
      }
    });
  }
};

// ==========================================
// Manage Requests Page (My Requests)
// ==========================================

let manageFilters = {
  page: 1,
  limit: 10,
  search: '',
  status: ''
};

const initManageRequestsPage = async () => {
  const container = document.getElementById('my-requests-container');
  if (!container) return;

  if (!auth.requireAuth()) return;

  const isAdmin = auth.getUser()?.role === 'admin';

  // Setup search handler
  const searchInput = document.querySelector('.donation-search input[type="search"]');
  if (searchInput && !searchInput.dataset.listenerAttached) {
    searchInput.dataset.listenerAttached = 'true';
    let timeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        manageFilters.search = e.target.value.trim();
        manageFilters.page = 1;
        loadMyRequests();
      }, 350);
    });
  }

  loadMyRequests();
};

const loadMyRequests = async () => {
  const container = document.getElementById('my-requests-container');
  if (!container) return;

  showLoadingState('my-requests-container');

  try {
    const data = await fetchMyRequests(manageFilters);
    const requests = data.items || [];
    const isAdmin = auth.getUser()?.role === 'admin';

    if (requests.length === 0) {
      container.innerHTML = `
        <div class="empty-state text-center py-5">
          <i class="fa-solid fa-inbox text-muted" style="font-size: 3rem;"></i>
          <h4 class="text-muted mt-3">You have no requests yet</h4>
          <p class="text-secondary">When you submit help requests, they will appear here.</p>
          <a href="Create-Request.html" class="btn btn-primary mt-2">
            <i class="fa-solid fa-plus"></i> Create a Request
          </a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="row g-3">
        ${requests.map(request => `
          <div class="col-12">
            <div class="card shadow-sm">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
                  <div class="flex-grow-1">
                    <h5 class="card-title mb-1">${escapeHtml(request.title)}</h5>
                    <p class="card-text text-secondary mb-2">${escapeHtml(request.description.substring(0, 160))}${request.description.length > 160 ? '...' : ''}</p>
                    <small class="text-muted">
                      <i class="fa-solid fa-location-dot"></i> ${escapeHtml(request.region)} &bull;
                      <i class="fa-solid fa-tag"></i> ${escapeHtml(request.category)} &bull;
                      ${getUrgencyBadge(request.urgency)} &bull;
                      <i class="fa-regular fa-clock"></i> ${new Date(request.createdAt).toLocaleDateString()}
                    </small>
                    ${(request.offers && request.offers.length > 0) ? `
                      <div class="mt-1">
                        <small class="text-primary"><i class="fa-solid fa-hand-holding-heart"></i> ${request.offers.length} offer(s)</small>
                      </div>
                    ` : ''}
                  </div>
                  <div>
                    ${getStatusBadge(request.status)}
                  </div>
                </div>

                <div class="mt-3 pt-3 border-top d-flex gap-2 flex-wrap">
                  <a href="Request-Details.html?id=${encodeURIComponent(request.id)}" class="btn btn-sm btn-outline-primary">
                    <i class="fa-solid fa-eye"></i> View
                  </a>
                  ${['pending', 'approved'].includes(request.status) ? `
                    <button class="btn btn-sm btn-outline-info edit-request-btn"
                      data-id="${request.id}"
                      data-title="${escapeHtml(request.title)}"
                      data-category="${escapeHtml(request.category)}"
                      data-region="${escapeHtml(request.region)}"
                      data-description="${escapeHtml(request.description)}"
                      data-urgency="${escapeHtml(request.urgency)}"
                      data-phone="${escapeHtml(request.contactPhone || '')}">
                      <i class="fa-solid fa-pen-to-square"></i> Edit
                    </button>
                  ` : ''}
                  ${request.status === 'pending' ? `
                    <button class="btn btn-sm btn-outline-danger delete-request-btn" data-id="${request.id}">
                      <i class="fa-solid fa-trash"></i> Delete
                    </button>
                  ` : ''}
                  ${isAdmin ? `
                    <div class="dropdown">
                      <button class="btn btn-sm btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">
                        <i class="fa-solid fa-shield-halved"></i> Status
                      </button>
                      <ul class="dropdown-menu">
                        ${request.status !== 'approved' ? `<li><a class="dropdown-item admin-status-action text-success" data-id="${request.id}" data-status="approved" href="#"><i class="fa-solid fa-check"></i> Approve</a></li>` : ''}
                        ${request.status !== 'in_progress' ? `<li><a class="dropdown-item admin-status-action text-info" data-id="${request.id}" data-status="in_progress" href="#"><i class="fa-solid fa-spinner"></i> In Progress</a></li>` : ''}
                        ${request.status !== 'completed' ? `<li><a class="dropdown-item admin-status-action text-primary" data-id="${request.id}" data-status="completed" href="#"><i class="fa-solid fa-check-double"></i> Complete</a></li>` : ''}
                        <li><hr class="dropdown-divider"></li>
                        <li><a class="dropdown-item admin-status-action text-danger" data-id="${request.id}" data-status="rejected" href="#"><i class="fa-solid fa-xmark"></i> Reject</a></li>
                        <li><a class="dropdown-item admin-status-action text-secondary" data-id="${request.id}" data-status="cancelled" href="#"><i class="fa-solid fa-ban"></i> Cancel</a></li>
                      </ul>
                    </div>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Edit Request Modal -->
      <div class="modal fade" id="editRequestModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title"><i class="fa-solid fa-pen-to-square me-2"></i>Edit Help Request</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <form id="editRequestForm">
                <input type="hidden" id="editRequestId">
                <div class="mb-3">
                  <label class="form-label">Title <span class="text-danger">*</span></label>
                  <input type="text" class="form-control" id="editTitle" required>
                </div>
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Category <span class="text-danger">*</span></label>
                    <select class="form-select" id="editCategory" required>
                      <option value="Education">Education</option>
                      <option value="Food & Essentials">Food &amp; Essentials</option>
                      <option value="Clothing">Clothing</option>
                      <option value="Medical & Healthcare">Medical &amp; Healthcare</option>
                      <option value="Shelter & Bedding">Shelter &amp; Bedding</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Region <span class="text-danger">*</span></label>
                    <select class="form-select" id="editRegion" required>
                      <option value="Alexandria">Alexandria</option>
                      <option value="Cairo">Cairo</option>
                      <option value="Giza">Giza</option>
                      <option value="Fayoum">Fayoum</option>
                      <option value="Aswan">Aswan</option>
                      <option value="Luxor">Luxor</option>
                      <option value="Port Said">Port Said</option>
                      <option value="Suez">Suez</option>
                      <option value="Other Region">Other Region</option>
                    </select>
                  </div>
                </div>
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Urgency</label>
                    <select class="form-select" id="editUrgency">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Contact Phone</label>
                    <input type="tel" class="form-control" id="editPhone" placeholder="Optional">
                  </div>
                </div>
                <div class="mb-3">
                  <label class="form-label">Description <span class="text-danger">*</span></label>
                  <textarea class="form-control" id="editDescription" rows="4" required></textarea>
                </div>
                <div id="editFormError" class="alert alert-danger d-none"></div>
              </form>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="button" class="btn btn-primary" id="saveEditRequestBtn">
                <i class="fa-solid fa-floppy-disk"></i> Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    // ---- Pagination ----
    if (data.totalPages > 1) {
      const paginationWrapper = document.createElement('div');
      paginationWrapper.id = 'my-requests-pagination';
      container.appendChild(paginationWrapper);
      renderManagePagination(data.page, data.totalPages);
    }

    // ---- Delete handlers ----
    container.querySelectorAll('.delete-request-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        if (!confirm('Delete this pending request? This cannot be undone.')) return;
        btn.disabled = true;
        try {
          await deleteRequest(id);
          showNotification('Request deleted successfully.', 'success');
          loadMyRequests();
        } catch (err) {
          btn.disabled = false;
          showNotification(err.message || 'Failed to delete request', 'danger');
        }
      });
    });

    // ---- Admin status handlers ----
    container.querySelectorAll('.admin-status-action').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const id = btn.dataset.id;
        const status = btn.dataset.status;
        if (['rejected', 'cancelled'].includes(status)) {
          if (!confirm(`${status === 'rejected' ? 'Reject' : 'Cancel'} this request?`)) return;
        }
        try {
          await updateRequestStatus(id, status);
          showNotification(`Request status updated to "${status}"`, 'success');
          loadMyRequests();
        } catch (err) {
          showNotification(err.message || 'Failed to update status', 'danger');
        }
      });
    });

    // ---- Edit modal ----
    const editModalEl = document.getElementById('editRequestModal');
    let editBsModal = null;
    if (editModalEl) {
      editBsModal = bootstrap.Modal.getOrCreateInstance(editModalEl);
    }

    container.querySelectorAll('.edit-request-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('editRequestId').value = btn.dataset.id;
        document.getElementById('editTitle').value = btn.dataset.title;
        document.getElementById('editCategory').value = btn.dataset.category;
        document.getElementById('editRegion').value = btn.dataset.region;
        document.getElementById('editUrgency').value = btn.dataset.urgency;
        document.getElementById('editPhone').value = btn.dataset.phone;
        document.getElementById('editDescription').value = btn.dataset.description;
        document.getElementById('editFormError').classList.add('d-none');
        if (editBsModal) editBsModal.show();
      });
    });

    const saveEditBtn = document.getElementById('saveEditRequestBtn');
    const editFormError = document.getElementById('editFormError');
    if (saveEditBtn) {
      saveEditBtn.addEventListener('click', async () => {
        const id = document.getElementById('editRequestId').value;
        const title = document.getElementById('editTitle').value.trim();
        const description = document.getElementById('editDescription').value.trim();

        if (!title || !description) {
          editFormError.textContent = 'Title and Description cannot be empty.';
          editFormError.classList.remove('d-none');
          return;
        }

        const payload = {
          title,
          category: document.getElementById('editCategory').value,
          region: document.getElementById('editRegion').value,
          urgency: document.getElementById('editUrgency').value,
          contactPhone: document.getElementById('editPhone').value.trim() || null,
          description
        };

        saveEditBtn.disabled = true;
        saveEditBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Saving...';
        editFormError.classList.add('d-none');

        try {
          await updateRequest(id, payload);
          showNotification('Request updated successfully.', 'success');
          if (editBsModal) editBsModal.hide();
          loadMyRequests();
        } catch (err) {
          saveEditBtn.disabled = false;
          saveEditBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';
          editFormError.textContent = err.message || 'Failed to update request';
          editFormError.classList.remove('d-none');
        }
      });
    }

  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-danger">
        <i class="fa-solid fa-exclamation-triangle"></i>
        ${escapeHtml(err.message || 'Failed to load your requests')}
      </div>
    `;
  }
};

const renderManagePagination = (page, totalPages) => {
  const wrapper = document.getElementById('my-requests-pagination');
  if (!wrapper) return;

  let html = `<nav class="d-flex justify-content-center mt-3" aria-label="My requests navigation"><ul class="pagination pagination-sm mb-0">`;
  html += `<li class="page-item ${page <= 1 ? 'disabled' : ''}"><button class="page-link" data-page="${page - 1}">« Prev</button></li>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === page ? 'active' : ''}"><button class="page-link" data-page="${i}">${i}</button></li>`;
  }
  html += `<li class="page-item ${page >= totalPages ? 'disabled' : ''}"><button class="page-link" data-page="${page + 1}">Next »</button></li>`;
  html += `</ul></nav>`;
  wrapper.innerHTML = html;

  wrapper.querySelectorAll('.page-link').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const newPage = parseInt(btn.dataset.page, 10);
      if (newPage && newPage !== page && newPage >= 1 && newPage <= totalPages) {
        manageFilters.page = newPage;
        loadMyRequests();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
};

// ==========================================
// Admin Manage Page (admin-manage.html)
// ==========================================

let adminFilters = {
  page: 1,
  limit: 20,
  status: 'pending',
  search: ''
};

const initAdminManagePage = async () => {
  const container = document.getElementById('admin-requests-container') || document.querySelector('.page-content');
  if (!container) return;
  if (!window.location.pathname.includes('admin-manage')) return;

  if (!auth.requireRole('admin')) return;

  container.innerHTML = `
    <div id="notification-container"></div>

    <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
      <div>
        <h2><i class="fa-solid fa-shield-halved text-primary me-2"></i>Admin — Manage Help Requests</h2>
        <p class="text-muted mb-0">Review, approve, reject, and monitor all platform help requests.</p>
      </div>
      <span class="text-muted small" id="adminTotalCount"></span>
    </div>

    <!-- Filters -->
    <div class="card mb-4 shadow-sm">
      <div class="card-body">
        <div class="row g-2 align-items-center">
          <div class="col-md-5">
            <div class="input-group">
              <span class="input-group-text"><i class="fa-solid fa-magnifying-glass"></i></span>
              <input type="text" id="adminSearchInput" class="form-control" placeholder="Search by title, description, category...">
            </div>
          </div>
          <div class="col-md-4">
            <select id="adminStatusSelect" class="form-select">
              <option value="">All Statuses</option>
              <option value="pending" selected>Pending Review</option>
              <option value="approved">Approved</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div class="col-md-3">
            <select id="adminUrgencySelect" class="form-select">
              <option value="">All Urgencies</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <div id="admin-table-container">
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div>
      </div>
    </div>

    <div id="admin-pagination-container" class="d-flex justify-content-center mt-3"></div>
  `;

  const loadAdminRequests = async () => {
    const tableContainer = document.getElementById('admin-table-container');
    tableContainer.innerHTML = `
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div>
      </div>
    `;

    try {
      const data = await fetchRequests(adminFilters);
      const requests = data.items || [];
      const totalEl = document.getElementById('adminTotalCount');
      if (totalEl) totalEl.textContent = `${data.total || 0} request${data.total !== 1 ? 's' : ''} found`;

      if (requests.length === 0) {
        tableContainer.innerHTML = `
          <div class="card p-5 text-center text-muted shadow-sm">
            <i class="fa-solid fa-circle-check fs-1 text-success mb-3"></i>
            <h5>No requests match the current filters</h5>
            <p class="mb-0 small">Try a different status or clear the search.</p>
          </div>
        `;
        document.getElementById('admin-pagination-container').innerHTML = '';
        return;
      }

      tableContainer.innerHTML = `
        <div class="table-responsive card shadow-sm">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width:50px">ID</th>
                <th>Title / User</th>
                <th>Category</th>
                <th>Region</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Date</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${requests.map(req => `
                <tr>
                  <td><strong class="text-muted">#${req.id}</strong></td>
                  <td>
                    <div class="fw-semibold">
                      <a href="Request-Details.html?id=${req.id}" class="text-decoration-none text-dark">
                        ${escapeHtml(req.title)}
                      </a>
                    </div>
                    <small class="text-muted"><i class="fa-solid fa-user"></i> ${escapeHtml(req.user?.name || 'Anonymous')}</small>
                  </td>
                  <td><span class="badge bg-light text-dark border">${escapeHtml(req.category)}</span></td>
                  <td><small>${escapeHtml(req.region)}</small></td>
                  <td>${getUrgencyBadge(req.urgency)}</td>
                  <td>${getStatusBadge(req.status)}</td>
                  <td><small class="text-muted">${new Date(req.createdAt).toLocaleDateString()}</small></td>
                  <td class="text-end">
                    <div class="btn-group btn-group-sm">
                      <a href="Request-Details.html?id=${req.id}" class="btn btn-outline-secondary" title="View Details">
                        <i class="fa-solid fa-eye"></i>
                      </a>
                      ${!['completed', 'rejected', 'cancelled'].includes(req.status) ? `
                        ${req.status !== 'approved' ? `
                          <button class="btn btn-outline-success admin-quick-approve" data-id="${req.id}" title="Approve">
                            <i class="fa-solid fa-check"></i>
                          </button>
                        ` : ''}
                        <button class="btn btn-outline-danger admin-quick-reject" data-id="${req.id}" title="Reject">
                          <i class="fa-solid fa-xmark"></i>
                        </button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      // Pagination
      const paginationContainer = document.getElementById('admin-pagination-container');
      if (data.totalPages > 1) {
        let pHtml = `<nav aria-label="Admin requests navigation"><ul class="pagination pagination-sm mb-0">`;
        pHtml += `<li class="page-item ${data.page <= 1 ? 'disabled' : ''}"><button class="page-link" data-page="${data.page - 1}">« Prev</button></li>`;
        for (let i = 1; i <= data.totalPages; i++) {
          pHtml += `<li class="page-item ${i === data.page ? 'active' : ''}"><button class="page-link" data-page="${i}">${i}</button></li>`;
        }
        pHtml += `<li class="page-item ${data.page >= data.totalPages ? 'disabled' : ''}"><button class="page-link" data-page="${data.page + 1}">Next »</button></li>`;
        pHtml += `</ul></nav>`;
        paginationContainer.innerHTML = pHtml;
        paginationContainer.querySelectorAll('.page-link').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            const newPage = parseInt(btn.dataset.page, 10);
            if (newPage && newPage !== data.page && newPage >= 1 && newPage <= data.totalPages) {
              adminFilters.page = newPage;
              loadAdminRequests();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          });
        });
      } else {
        paginationContainer.innerHTML = '';
      }

      // Approve handlers
      tableContainer.querySelectorAll('.admin-quick-approve').forEach(btn => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            await updateRequestStatus(btn.dataset.id, 'approved');
            showNotification(`Request #${btn.dataset.id} approved`, 'success');
            loadAdminRequests();
          } catch (err) {
            btn.disabled = false;
            showNotification(err.message || 'Failed to approve', 'danger');
          }
        });
      });

      // Reject handlers
      tableContainer.querySelectorAll('.admin-quick-reject').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm(`Reject request #${btn.dataset.id}?`)) return;
          btn.disabled = true;
          try {
            await updateRequestStatus(btn.dataset.id, 'rejected');
            showNotification(`Request #${btn.dataset.id} rejected`, 'success');
            loadAdminRequests();
          } catch (err) {
            btn.disabled = false;
            showNotification(err.message || 'Failed to reject', 'danger');
          }
        });
      });

    } catch (err) {
      tableContainer.innerHTML = `
        <div class="alert alert-danger">
          <i class="fa-solid fa-exclamation-triangle me-2"></i>
          ${escapeHtml(err.message || 'Error loading requests')}
        </div>
      `;
    }
  };

  // Wire up filters
  const statusSelect = document.getElementById('adminStatusSelect');
  if (statusSelect) {
    statusSelect.addEventListener('change', () => {
      adminFilters.status = statusSelect.value;
      adminFilters.page = 1;
      loadAdminRequests();
    });
  }

  const urgencySelect = document.getElementById('adminUrgencySelect');
  if (urgencySelect) {
    urgencySelect.addEventListener('change', () => {
      adminFilters.urgency = urgencySelect.value;
      adminFilters.page = 1;
      loadAdminRequests();
    });
  }

  const searchInput = document.getElementById('adminSearchInput');
  if (searchInput) {
    let timeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        adminFilters.search = e.target.value.trim();
        adminFilters.page = 1;
        loadAdminRequests();
      }, 350);
    });
  }

  loadAdminRequests();
};

// ==========================================
// Global Navigation / Links Setup
// ==========================================

const updateTopNav = () => {
  const topNav = document.querySelector('.top-nav');
  if (!topNav) return;

  const currentPath = window.location.pathname;
  const isAdmin = auth.getUser()?.role === 'admin';

  let navHtml = `
    <a href="Browse-Requests.html" class="${currentPath.includes('Browse-Requests') ? 'active' : ''}">Browse Requests</a>
    <a href="Create-Request.html" class="${currentPath.includes('Create-Request') ? 'active' : ''}">Create Request</a>
    <a href="Manage-Help-Requests-Dynamic.html" class="${currentPath.includes('Manage-Help-Requests-Dynamic') ? 'active' : ''}">My Requests</a>
  `;

  if (isAdmin) {
    navHtml += `
      <a href="admin-manage.html" class="${currentPath.includes('admin-manage') ? 'active' : ''}">Admin Manage</a>
    `;
  }

  topNav.innerHTML = navHtml;
};

// ==========================================
// Initialization on DOMContentLoaded
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  updateTopNav();

  const path = window.location.pathname;
  if (path.includes('Browse-Requests')) {
    initBrowseRequestsPage();
  } else if (path.includes('Create-Request')) {
    initCreateRequestPage();
  } else if (path.includes('Request-Details')) {
    initRequestDetailsPage();
  } else if (path.includes('Manage-Help-Requests-Dynamic')) {
    initManageRequestsPage();
  } else if (path.includes('admin-manage')) {
    initAdminManagePage();
  }
});

// Expose public API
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
