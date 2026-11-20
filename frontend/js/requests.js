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
    body: { message }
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
    'pending': { icon: 'fa-regular fa-clock', label: 'Pending', className: 'pending' },
    'approved': { icon: 'fa-solid fa-circle-check', label: 'Approved', className: 'approved' },
    'in_progress': { icon: 'fa-solid fa-spinner', label: 'In Progress', className: 'in-progress' },
    'completed': { icon: 'fa-solid fa-check-double', label: 'Completed', className: 'completed' },
    'rejected': { icon: 'fa-solid fa-x', label: 'Rejected', className: 'rejected' },
    'cancelled': { icon: 'fa-solid fa-ban', label: 'Cancelled', className: 'cancelled' }
  };

  const config = statusConfig[status] || statusConfig['pending'];
  return `<span class="status-badge ${config.className}">
    <i class="${config.icon}"></i> ${escapeHtml(config.label)}
  </span>`;
};

const getUrgencyBadge = (urgency) => {
  const urgencyConfig = {
    'low': { icon: 'fa-solid fa-circle text-success', label: 'Low' },
    'medium': { icon: 'fa-solid fa-circle text-warning', label: 'Medium' },
    'high': { icon: 'fa-solid fa-circle text-danger', label: 'High' },
    'critical': { icon: 'fa-solid fa-circle text-danger', label: 'Critical' }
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

        <p class="card-desc">
          ${escapeHtml(request.description.substring(0, 100))}${request.description.length > 100 ? '...' : ''}
        </p>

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

const renderPagination = (page, totalPages, onPageChange) => {
  let paginationContainer = document.getElementById('requests-pagination');
  if (!paginationContainer) {
    paginationContainer = document.createElement('div');
    paginationContainer.id = 'requests-pagination';
    paginationContainer.className = 'd-flex justify-content-center my-4';
    const grid = document.getElementById('requests-grid');
    if (grid) grid.insertAdjacentElement('afterend', paginationContainer);
  }

  if (totalPages <= 1) {
    paginationContainer.innerHTML = '';
    return;
  }

  let html = `<nav aria-label="Page navigation"><ul class="pagination pagination-sm mb-0">`;
  html += `<li class="page-item ${page <= 1 ? 'disabled' : ''}">
    <button class="page-link" data-page="${page - 1}">&laquo; Previous</button>
  </li>`;

  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === page ? 'active' : ''}">
      <button class="page-link" data-page="${i}">${i}</button>
    </li>`;
  }

  html += `<li class="page-item ${page >= totalPages ? 'disabled' : ''}">
    <button class="page-link" data-page="${page + 1}">Next &raquo;</button>
  </li></ul></nav>`;

  paginationContainer.innerHTML = html;

  paginationContainer.querySelectorAll('.page-link').forEach(btn => {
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
    renderPagination(data.page, data.totalPages, (newPage) => {
      browseFilters.page = newPage;
      loadBrowseRequests();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  } catch (err) {
    showNotification(err.message || 'Failed to load requests', 'danger');
  }
};

const initBrowseRequestsPage = async () => {
  const container = document.getElementById('requests-grid');
  if (!container) return;

  const isAdmin = auth.getUser()?.role === 'admin';
  const statusFilter = document.getElementById('statusFilter');

  if (statusFilter) {
    if (isAdmin) {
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
      statusFilter.innerHTML = `
        <option value="approved">Approved</option>
      `;
      browseFilters.status = 'approved';
    }
  }

  // Setup category filter chips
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

  // Setup urgency and status dropdowns
  const urgencyFilter = document.getElementById('urgencyFilter');
  if (urgencyFilter) {
    urgencyFilter.addEventListener('change', () => {
      browseFilters.urgency = urgencyFilter.value;
      browseFilters.page = 1;
      loadBrowseRequests();
    });
  }

  if (statusFilter) {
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
      title: formData.get('title'),
      category: formData.get('category'),
      region: formData.get('region'),
      description: formData.get('description'),
      urgency: formData.get('urgency') || 'medium',
      contactPhone: formData.get('contact_phone') || null
    };

    const submitBtn = form.querySelector('.submit-btn') || form.querySelector('button[type="submit"]');
    const originalContent = submitBtn ? submitBtn.innerHTML : 'Submit';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating...';
    }

    try {
      await createRequest(requestData);
      showNotification('Request created successfully!', 'success');
      setTimeout(() => {
        window.location.href = 'Browse-Requests.html';
      }, 1200);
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

  // Handle missing ?id= by redirecting to Browse-Requests
  if (!requestId || !requestId.trim()) {
    window.location.replace('Browse-Requests.html');
    return;
  }

  showLoadingState('request-detail');

  let request;
  try {
    request = await fetchRequestById(requestId);
  } catch (err) {
    showNotification(err.message || 'Request not found', 'danger');
    setTimeout(() => {
      window.location.replace('Browse-Requests.html');
    }, 1500);
    return;
  }

  if (!request) {
    window.location.replace('Browse-Requests.html');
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

  detailContainer.innerHTML = `
    <div class="request-detail-hero">
      <img src="${PLACEHOLDER_SVG}" alt="${escapeHtml(request.title)}" class="detail-image w-100" style="max-height: 350px; object-fit: cover; border-radius: 12px;">
    </div>

    <div class="request-detail-content mt-4">
      <div class="detail-header d-flex justify-content-between align-items-start mb-3">
        <div>
          <h1 class="detail-title mb-1">${escapeHtml(request.title)}</h1>
          <p class="detail-meta text-muted">
            <i class="fa-solid fa-user"></i> Posted by ${escapeHtml(request.user?.name || 'Community Member')}
            <span class="ms-3"><i class="fa-solid fa-calendar"></i> ${escapeHtml(createdDate)}</span>
          </p>
        </div>
        <div class="detail-badges">
          ${getStatusBadge(request.status)}
          ${getUrgencyBadge(request.urgency)}
        </div>
      </div>

      <div class="detail-info-grid row g-3 mb-4">
        <div class="col-md-3">
          <div class="p-3 border rounded">
            <span class="text-muted d-block small">Category</span>
            <strong>${escapeHtml(request.category)}</strong>
          </div>
        </div>
        <div class="col-md-3">
          <div class="p-3 border rounded">
            <span class="text-muted d-block small">Location</span>
            <strong>${escapeHtml(request.region)}, Egypt</strong>
          </div>
        </div>
        <div class="col-md-3">
          <div class="p-3 border rounded">
            <span class="text-muted d-block small">Contact</span>
            <strong>${request.contactPhone ? escapeHtml(request.contactPhone) : '<span class="text-muted">Hidden</span>'}</strong>
          </div>
        </div>
        <div class="col-md-3">
          <div class="p-3 border rounded">
            <span class="text-muted d-block small">Status</span>
            <strong>${escapeHtml(request.status)}</strong>
          </div>
        </div>
      </div>

      <div class="detail-section mb-4">
        <h3>Description</h3>
        <p class="detail-description text-secondary" style="white-space: pre-line;">${escapeHtml(request.description)}</p>
      </div>

      <div id="offers-container"></div>

      <div class="detail-actions d-flex gap-3 mt-4">
        <a href="Browse-Requests.html" class="btn btn-outline-secondary">
          <i class="fa-solid fa-arrow-left"></i> Back to Requests
        </a>
        ${request.status === 'approved' && (!currentUser || currentUser.id !== request.userId) ? `
          <button class="btn btn-primary" id="open-offer-modal-btn">
            <i class="fa-solid fa-hand"></i> I Can Help
          </button>
        ` : ''}
      </div>
    </div>

    <!-- Offer Modal -->
    <div class="modal fade" id="offerModal" tabindex="-1" aria-labelledby="offerModalLabel" aria-hidden="true">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="offerModalLabel">Offer Assistance</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <p class="text-muted small">Let the requester know how you can help fulfill this request.</p>
            <div id="offer-modal-error" class="alert alert-danger d-none"></div>
            <div class="mb-3">
              <label for="offerMessage" class="form-label">Message (optional)</label>
              <textarea class="form-control" id="offerMessage" rows="3" placeholder="I have the requested items and can deliver them..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-primary" id="submit-offer-btn">Send Offer</button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Offers list shown ONLY to the request owner or admin
  if (isOwner || isAdmin) {
    const offersContainer = document.getElementById('offers-container');
    const offers = request.offers || [];
    let offersHtml = `
      <div class="detail-section border-top pt-4">
        <h3>Help Offers (${offers.length})</h3>
    `;

    if (offers.length === 0) {
      offersHtml += `<p class="text-muted">No offers submitted yet.</p>`;
    } else {
      offersHtml += `<div class="list-group mt-3">`;
      offers.forEach(offer => {
        const offerDate = new Date(offer.createdAt).toLocaleDateString();
        offersHtml += `
          <div class="list-group-item d-flex justify-content-between align-items-center">
            <div>
              <div class="fw-bold">${escapeHtml(offer.user?.name || 'Community Member')}</div>
              <p class="mb-1 text-muted">${offer.message ? `"${escapeHtml(offer.message)}"` : '<em>No message attached</em>'}</p>
              <small class="text-secondary">${escapeHtml(offerDate)}</small>
            </div>
            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-${offer.status === 'accepted' ? 'success' : offer.status === 'declined' ? 'danger' : 'warning'}">
                ${escapeHtml(offer.status)}
              </span>
              ${offer.status === 'pending' ? `
                <button class="btn btn-sm btn-success offer-action-btn" data-offer-id="${offer.id}" data-status="accepted">Accept</button>
                <button class="btn btn-sm btn-outline-danger offer-action-btn" data-offer-id="${offer.id}" data-status="declined">Decline</button>
              ` : ''}
            </div>
          </div>
        `;
      });
      offersHtml += `</div>`;
    }
    offersHtml += `</div>`;
    offersContainer.innerHTML = offersHtml;

    // Attach offer action listeners
    offersContainer.querySelectorAll('.offer-action-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const offerId = btn.dataset.offerId;
        const newStatus = btn.dataset.status;
        try {
          await updateOfferStatus(offerId, newStatus);
          showNotification(`Offer ${newStatus}`, 'success');
          setTimeout(() => initRequestDetailsPage(), 800);
        } catch (err) {
          showNotification(err.message || 'Failed to update offer', 'danger');
        }
      });
    });
  }

  // Setup Offer Modal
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
      const message = document.getElementById('offerMessage')?.value;
      const errBox = document.getElementById('offer-modal-error');
      errBox.classList.add('d-none');
      submitOfferBtn.disabled = true;
      submitOfferBtn.textContent = 'Sending...';

      try {
        await createOffer(requestId, message);
        showNotification('Offer submitted successfully! Thank you for helping.', 'success');
        const modalEl = document.getElementById('offerModal');
        const bsModal = bootstrap.Modal.getInstance(modalEl);
        if (bsModal) bsModal.hide();
        setTimeout(() => initRequestDetailsPage(), 800);
      } catch (err) {
        submitOfferBtn.disabled = false;
        submitOfferBtn.textContent = 'Send Offer';
        errBox.textContent = err.message || 'Failed to submit offer';
        errBox.classList.remove('d-none');
      }
    });
  }
};

// ==========================================
// Manage Requests Page (My Requests)
// ==========================================

const initManageRequestsPage = async () => {
  const container = document.getElementById('my-requests-container');
  if (!container) return;

  if (!auth.requireAuth()) return;

  showLoadingState('my-requests-container');

  try {
    const data = await fetchMyRequests();
    const requests = data.items || [];
    const isAdmin = auth.getUser()?.role === 'admin';

    if (requests.length === 0) {
      container.innerHTML = `
        <div class="empty-state text-center py-5">
          <i class="fa-solid fa-inbox text-muted" style="font-size: 3rem;"></i>
          <h4 class="text-muted mt-3">You have no requests yet</h4>
          <p class="text-secondary">When you submit help requests, they will appear here.</p>
          <a href="Create-Request.html" class="btn btn-primary mt-2">
            <i class="fa-solid fa-plus"></i> Create Request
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
                    <p class="card-text text-secondary mb-2">${escapeHtml(request.description.substring(0, 150))}${request.description.length > 150 ? '...' : ''}</p>
                    <small class="text-muted">
                      <i class="fa-solid fa-location-dot"></i> ${escapeHtml(request.region)} &bull;
                      <i class="fa-solid fa-tag"></i> ${escapeHtml(request.category)} &bull;
                      ${getUrgencyBadge(request.urgency)}
                    </small>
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
                        Status
                      </button>
                      <ul class="dropdown-menu">
                        <li><a class="dropdown-item admin-status-action" data-id="${request.id}" data-status="approved">Approve</a></li>
                        <li><a class="dropdown-item admin-status-action" data-id="${request.id}" data-status="in_progress">In Progress</a></li>
                        <li><a class="dropdown-item admin-status-action" data-id="${request.id}" data-status="completed">Complete</a></li>
                        <li><hr class="dropdown-divider"></li>
                        <li><a class="dropdown-item admin-status-action text-danger" data-id="${request.id}" data-status="rejected">Reject</a></li>
                        <li><a class="dropdown-item admin-status-action text-secondary" data-id="${request.id}" data-status="cancelled">Cancel</a></li>
                      </ul>
                    </div>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Edit Modal -->
      <div class="modal fade" id="editRequestModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">Edit Help Request</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <form id="editRequestForm">
                <input type="hidden" id="editRequestId">
                <div class="mb-3">
                  <label class="form-label">Title</label>
                  <input type="text" class="form-control" id="editTitle" required>
                </div>
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Category</label>
                    <select class="form-select" id="editCategory" required>
                      <option value="Education">Education</option>
                      <option value="Food & Essentials">Food & Essentials</option>
                      <option value="Clothing">Clothing</option>
                      <option value="Medical & Healthcare">Medical & Healthcare</option>
                      <option value="Shelter & Bedding">Shelter & Bedding</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Region</label>
                    <input type="text" class="form-control" id="editRegion" required>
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
                    <input type="text" class="form-control" id="editPhone">
                  </div>
                </div>
                <div class="mb-3">
                  <label class="form-label">Description</label>
                  <textarea class="form-control" id="editDescription" rows="4" required></textarea>
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="button" class="btn btn-primary" id="saveEditRequestBtn">Save Changes</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Attach listeners
    // Delete
    container.querySelectorAll('.delete-request-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        if (confirm('Are you sure you want to delete this pending request?')) {
          try {
            await deleteRequest(id);
            showNotification('Request deleted successfully', 'success');
            initManageRequestsPage();
          } catch (err) {
            showNotification(err.message || 'Failed to delete request', 'danger');
          }
        }
      });
    });

    // Admin status action
    container.querySelectorAll('.admin-status-action').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const status = btn.dataset.status;
        try {
          await updateRequestStatus(id, status);
          showNotification(`Request status updated to ${status}`, 'success');
          initManageRequestsPage();
        } catch (err) {
          showNotification(err.message || 'Failed to update status', 'danger');
        }
      });
    });

    // Edit Modal
    const editModalEl = document.getElementById('editRequestModal');
    let editBsModal = null;
    if (editModalEl) editBsModal = new bootstrap.Modal(editModalEl);

    container.querySelectorAll('.edit-request-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('editRequestId').value = btn.dataset.id;
        document.getElementById('editTitle').value = btn.dataset.title;
        document.getElementById('editCategory').value = btn.dataset.category;
        document.getElementById('editRegion').value = btn.dataset.region;
        document.getElementById('editUrgency').value = btn.dataset.urgency;
        document.getElementById('editPhone').value = btn.dataset.phone;
        document.getElementById('editDescription').value = btn.dataset.description;
        if (editBsModal) editBsModal.show();
      });
    });

    const saveEditBtn = document.getElementById('saveEditRequestBtn');
    if (saveEditBtn) {
      saveEditBtn.addEventListener('click', async () => {
        const id = document.getElementById('editRequestId').value;
        const payload = {
          title: document.getElementById('editTitle').value.trim(),
          category: document.getElementById('editCategory').value,
          region: document.getElementById('editRegion').value.trim(),
          urgency: document.getElementById('editUrgency').value,
          contactPhone: document.getElementById('editPhone').value.trim() || null,
          description: document.getElementById('editDescription').value.trim()
        };

        saveEditBtn.disabled = true;
        saveEditBtn.textContent = 'Saving...';
        try {
          await updateRequest(id, payload);
          showNotification('Request updated successfully', 'success');
          if (editBsModal) editBsModal.hide();
          initManageRequestsPage();
        } catch (err) {
          saveEditBtn.disabled = false;
          saveEditBtn.textContent = 'Save Changes';
          showNotification(err.message || 'Failed to update request', 'danger');
        }
      });
    }

  } catch (err) {
    showNotification(err.message || 'Failed to load your requests', 'danger');
  }
};

// ==========================================
// Admin Manage Page (admin-manage.html)
// ==========================================

let adminFilters = {
  page: 1,
  limit: 20,
  status: '',
  search: ''
};

const initAdminManagePage = async () => {
  const container = document.getElementById('admin-requests-container') || document.querySelector('.page-content');
  if (!container || !window.location.pathname.includes('admin-manage')) return;

  if (!auth.requireRole('admin')) return;

  container.innerHTML = `
    <div id="notification-container"></div>
    <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
      <div>
        <h2>Admin - Manage Help Requests</h2>
        <p class="text-muted">Review, approve, reject, and monitor all platform help requests.</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="card mb-4 shadow-sm">
      <div class="card-body">
        <div class="row g-2 align-items-center">
          <div class="col-md-4">
            <input type="text" id="adminSearchInput" class="form-control" placeholder="Search requests...">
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
          <div class="col-md-4 text-end">
            <span class="text-muted small" id="adminTotalCount"></span>
          </div>
        </div>
      </div>
    </div>

    <div id="admin-table-container">
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status"></div>
      </div>
    </div>
  `;

  adminFilters.status = 'pending';

  const loadAdminRequests = async () => {
    const tableContainer = document.getElementById('admin-table-container');
    tableContainer.innerHTML = `
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status"></div>
      </div>
    `;

    try {
      const data = await fetchRequests(adminFilters);
      const requests = data.items || [];
      document.getElementById('adminTotalCount').textContent = `Total: ${data.total || 0} requests`;

      if (requests.length === 0) {
        tableContainer.innerHTML = `
          <div class="card p-5 text-center text-muted">
            <i class="fa-solid fa-circle-check fs-1 text-success mb-3"></i>
            <h5>No requests matching filters</h5>
          </div>
        `;
        return;
      }

      tableContainer.innerHTML = `
        <div class="table-responsive card shadow-sm">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>User</th>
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
                  <td><strong>#${req.id}</strong></td>
                  <td>
                    <a href="Request-Details.html?id=${req.id}" class="fw-bold text-decoration-none">
                      ${escapeHtml(req.title)}
                    </a>
                  </td>
                  <td>${escapeHtml(req.user?.name || 'Anonymous')}</td>
                  <td><span class="badge bg-light text-dark border">${escapeHtml(req.category)}</span></td>
                  <td>${escapeHtml(req.region)}</td>
                  <td>${getUrgencyBadge(req.urgency)}</td>
                  <td>${getStatusBadge(req.status)}</td>
                  <td><small class="text-muted">${new Date(req.createdAt).toLocaleDateString()}</small></td>
                  <td class="text-end">
                    <div class="btn-group btn-group-sm">
                      <a href="Request-Details.html?id=${req.id}" class="btn btn-outline-secondary" title="View Details">
                        <i class="fa-solid fa-eye"></i>
                      </a>
                      ${req.status !== 'approved' ? `
                        <button class="btn btn-outline-success admin-quick-approve" data-id="${req.id}" title="Approve Request">
                          <i class="fa-solid fa-check"></i>
                        </button>
                      ` : ''}
                      ${req.status !== 'rejected' ? `
                        <button class="btn btn-outline-danger admin-quick-reject" data-id="${req.id}" title="Reject Request">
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

      // Attach action handlers
      tableContainer.querySelectorAll('.admin-quick-approve').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await updateRequestStatus(btn.dataset.id, 'approved');
            showNotification(`Request #${btn.dataset.id} approved`, 'success');
            loadAdminRequests();
          } catch (err) {
            showNotification(err.message || 'Failed to approve', 'danger');
          }
        });
      });

      tableContainer.querySelectorAll('.admin-quick-reject').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (confirm(`Are you sure you want to reject request #${btn.dataset.id}?`)) {
            try {
              await updateRequestStatus(btn.dataset.id, 'rejected');
              showNotification(`Request #${btn.dataset.id} rejected`, 'success');
              loadAdminRequests();
            } catch (err) {
              showNotification(err.message || 'Failed to reject', 'danger');
            }
          }
        });
      });

    } catch (err) {
      tableContainer.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message || 'Error loading requests')}</div>`;
    }
  };

  const statusSelect = document.getElementById('adminStatusSelect');
  if (statusSelect) {
    statusSelect.addEventListener('change', () => {
      adminFilters.status = statusSelect.value;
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

  if (currentPath.includes('Request-Details')) {
    navHtml += `
      <a href="#" class="active" onclick="return false;">Request Details</a>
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
