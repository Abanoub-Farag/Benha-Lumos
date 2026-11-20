/**
 * Lumos Requests Module - Frontend JavaScript
 * Handles all interactions with the Help Requests backend API
 * Uses vanilla JS, DOM manipulation, and Bootstrap for UI
 */

// ==========================================
// API Configuration
// ==========================================

const API_BASE_URL = 'http://localhost:5000/api'; // Update based on your backend URL
const REQUESTS_ENDPOINT = `${API_BASE_URL}/requests`;

// Helper to get auth token (if needed)
const getAuthToken = () => {
  return localStorage.getItem('token') || '';
};

// Helper to get headers
const getHeaders = () => {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getAuthToken()}`
  };
};

// ==========================================
// Notification/Toast System
// ==========================================

const showNotification = (message, type = 'info') => {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
  alertDiv.setAttribute('role', 'alert');
  alertDiv.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
  `;

  const container = document.getElementById('notification-container') || document.body;
  container.insertAdjacentElement('afterbegin', alertDiv);

  // Auto-dismiss after 5 seconds
  setTimeout(() => {
    alertDiv.remove();
  }, 5000);
};

// ==========================================
// API Functions
// ==========================================

/**
 * Fetch all requests from backend
 */
const fetchRequests = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    
    if (filters.status) params.append('status', filters.status);
    if (filters.urgency) params.append('urgency', filters.urgency);
    if (filters.category) params.append('category', filters.category);
    if (filters.region) params.append('region', filters.region);
    if (filters.userId) params.append('userId', filters.userId);

    const url = `${REQUESTS_ENDPOINT}${params.toString() ? '?' + params.toString() : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders()
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch requests: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching requests:', error);
    showNotification('Failed to load requests. Please try again.', 'danger');
    return [];
  }
};

/**
 * Fetch single request by ID
 */
const fetchRequestById = async (id) => {
  try {
    const url = `${REQUESTS_ENDPOINT}/${id}`;
    console.log('Fetching from:', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders()
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      throw new Error(`Failed to fetch request: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('Response data:', data);
    return data.data || null;
  } catch (error) {
    console.error('Error fetching request:', error);
    // Don't show notification here - let the caller handle it
    return null;
  }
};

/**
 * Create new request
 */
const createRequest = async (requestData) => {
  try {
    const response = await fetch(REQUESTS_ENDPOINT, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(requestData)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create request');
    }

    const data = await response.json();
    showNotification('Request created successfully!', 'success');
    return data.data;
  } catch (error) {
    console.error('Error creating request:', error);
    showNotification(error.message || 'Failed to create request', 'danger');
    return null;
  }
};

/**
 * Update request
 */
const updateRequest = async (id, updateData) => {
  try {
    const response = await fetch(`${REQUESTS_ENDPOINT}/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updateData)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update request');
    }

    const data = await response.json();
    showNotification('Request updated successfully!', 'success');
    return data.data;
  } catch (error) {
    console.error('Error updating request:', error);
    showNotification(error.message || 'Failed to update request', 'danger');
    return null;
  }
};

/**
 * Delete request
 */
const deleteRequest = async (id) => {
  try {
    const response = await fetch(`${REQUESTS_ENDPOINT}/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete request');
    }

    showNotification('Request deleted successfully!', 'success');
    return true;
  } catch (error) {
    console.error('Error deleting request:', error);
    showNotification(error.message || 'Failed to delete request', 'danger');
    return false;
  }
};

/**
 * Update request status
 */
const updateRequestStatus = async (id, status) => {
  try {
    const response = await fetch(`${REQUESTS_ENDPOINT}/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update status');
    }

    const data = await response.json();
    showNotification('Status updated successfully!', 'success');
    return data.data;
  } catch (error) {
    console.error('Error updating status:', error);
    showNotification(error.message || 'Failed to update status', 'danger');
    return null;
  }
};

// ==========================================
// UI Rendering Functions
// ==========================================

/**
 * Get status badge HTML
 */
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
    <i class="${config.icon}"></i> ${config.label}
  </span>`;
};

/**
 * Get urgency badge HTML
 */
const getUrgencyBadge = (urgency) => {
  const urgencyConfig = {
    'low': { icon: 'fa-solid fa-circle text-success', label: 'Low' },
    'medium': { icon: 'fa-solid fa-circle text-warning', label: 'Medium' },
    'high': { icon: 'fa-solid fa-circle text-danger', label: 'High' },
    'critical': { icon: 'fa-solid fa-circle text-danger', label: 'Critical' }
  };

  const config = urgencyConfig[urgency] || urgencyConfig['medium'];
  return `<span class="urgency-badge">
    <i class="${config.icon}"></i> ${config.label}
  </span>`;
};

/**
 * Create request card HTML
 */
const createRequestCard = (request) => {
  const defaultImage = 'https://via.placeholder.com/300x200?text=Help+Request';
  const createdDate = new Date(request.createdAt).toLocaleDateString();
  const userName = request.user?.name || 'Anonymous';
  const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase();

  return `
    <article class="request-card">
      <div class="card-media">
        <img src="${defaultImage}" alt="${request.title}" onerror="this.src='${defaultImage}'">
        <span class="card-user-badge" title="${userName}">@${userInitials.toLowerCase()}</span>
      </div>

      <div class="card-body">
        <div class="card-tags">
          ${getStatusBadge(request.status)}
          <span class="category-tag">${request.category}</span>
        </div>

        <h3 class="card-title">${request.title}</h3>

        <p class="card-location">
          <i class="fa-solid fa-location-dot"></i> ${request.region}, Egypt
        </p>

        <p class="card-desc">
          ${request.description.substring(0, 100)}${request.description.length > 100 ? '...' : ''}
        </p>

        <div class="card-meta">
          <small class="text-muted">
            <i class="fa-solid fa-calendar"></i> ${createdDate}
          </small>
          <small class="text-muted ms-2">
            ${getUrgencyBadge(request.urgency)}
          </small>
        </div>

        <a href="Request-Details.html?id=${request.id}" class="card-btn">
          <span>View Details</span>
          <i class="fa-solid fa-arrow-right"></i>
        </a>
      </div>
    </article>
  `;
};

/**
 * Render requests grid
 */
const renderRequestsGrid = (requests, containerId = 'requests-grid') => {
  const container = document.getElementById(containerId);
  
  if (!container) {
    console.error(`Container with ID "${containerId}" not found`);
    return;
  }

  if (requests.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center py-5">
        <div class="empty-state">
          <i class="fa-solid fa-inbox" style="font-size: 3rem; color: var(--text-secondary); margin-bottom: 1rem;"></i>
          <h4 class="text-muted">No requests found</h4>
          <p class="text-secondary">Try adjusting your filters or create a new request.</p>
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

/**
 * Add loading skeleton
 */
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

const initBrowseRequestsPage = async () => {
  const container = document.getElementById('requests-grid');
  if (!container) return; // Not on browse page

  showLoadingState();

  // Fetch and render requests
  const requests = await fetchRequests();
  renderRequestsGrid(requests);

  // Setup filters
  setupFilterChips();
  setupFilterControls();
  setupSearchFilter();
};

/**
 * Setup filter chips
 */
const setupFilterChips = () => {
  const filterChips = document.querySelectorAll('.filter-chip');
  
  filterChips.forEach(chip => {
    chip.addEventListener('click', async (e) => {
      e.preventDefault();

      // Remove active from all chips
      filterChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');

      // Get category from chip text
      const category = chip.dataset.filter;
      
      showLoadingState();
      
      if (category === 'all') {
        const requests = await fetchRequests();
        renderRequestsGrid(requests);
      } else {
        const requests = await fetchRequests({ category });
        renderRequestsGrid(requests);
      }
    });
  });
};

/**
 * Setup filter controls (urgency and status dropdowns)
 */
const setupFilterControls = () => {
  const urgencyFilter = document.getElementById('urgencyFilter');
  const statusFilter = document.getElementById('statusFilter');
  
  if (urgencyFilter) {
    urgencyFilter.addEventListener('change', applyFilters);
  }
  
  if (statusFilter) {
    statusFilter.addEventListener('change', applyFilters);
  }
};

/**
 * Apply all active filters
 */
const applyFilters = async () => {
  const activeChip = document.querySelector('.filter-chip.active');
  const category = activeChip?.dataset.filter;
  const urgency = document.getElementById('urgencyFilter')?.value;
  const status = document.getElementById('statusFilter')?.value;
  
  const filters = {};
  if (category && category !== 'all') filters.category = category;
  if (urgency) filters.urgency = urgency;
  if (status) filters.status = status;
  
  showLoadingState();
  const requests = await fetchRequests(filters);
  renderRequestsGrid(requests);
};

/**
 * Setup search filter
 */
const setupSearchFilter = () => {
  const searchInput = document.querySelector('.donation-search input');
  if (!searchInput) return;

  let searchTimeout;

  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const searchTerm = e.target.value.toLowerCase();

    searchTimeout = setTimeout(async () => {
      if (searchTerm.length < 2) {
        const requests = await fetchRequests();
        renderRequestsGrid(requests);
        return;
      }

      // Client-side search (can be moved to backend)
      const requests = await fetchRequests();
      const filtered = requests.filter(req =>
        req.title.toLowerCase().includes(searchTerm) ||
        req.description.toLowerCase().includes(searchTerm) ||
        req.category.toLowerCase().includes(searchTerm)
      );

      renderRequestsGrid(filtered);
    }, 300);
  });
};

// ==========================================
// Create Request Page
// ==========================================

const initCreateRequestPage = () => {
  const form = document.querySelector('.form-card');
  if (!form) return; // Not on create page

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Collect form data
    const formData = new FormData(form);
    
    // Get current user ID (default to 1 for testing, should come from auth)
    const userId = parseInt(localStorage.getItem('userId') || '1');
    
    const requestData = {
      userId: userId,
      title: formData.get('title'),
      category: formData.get('category'),
      region: formData.get('region'),
      description: formData.get('description'),
      urgency: formData.get('urgency') || 'medium',
      contactPhone: formData.get('contact_phone') || null
    };

    // Client-side validation
    if (!requestData.title?.trim()) {
      showNotification('Please enter a request title', 'warning');
      return;
    }
    if (!requestData.category) {
      showNotification('Please select a category', 'warning');
      return;
    }
    if (!requestData.region) {
      showNotification('Please select a region', 'warning');
      return;
    }
    if (!requestData.description?.trim()) {
      showNotification('Please enter a description', 'warning');
      return;
    }

    // Show loading state on button
    const submitBtn = form.querySelector('.submit-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating...';

    // Create request
    const result = await createRequest(requestData);

    // Reset button
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;

    // Redirect on success
    if (result) {
      setTimeout(() => {
        window.location.href = 'Browse-Requests.html';
      }, 1500);
    }
  });

  // Add character counter for title
  const titleInput = form.querySelector('#requestTitle');
  if (titleInput) {
    titleInput.addEventListener('input', (e) => {
      const maxLength = 255;
      const currentLength = e.target.value.length;
      // You can add a counter display if needed
    });
  }

  // Add character counter for description
  const descInput = form.querySelector('#requestDescription');
  if (descInput) {
    descInput.addEventListener('input', (e) => {
      const maxLength = 500;
      const currentLength = e.target.value.length;
      // You can add a counter display if needed
    });
  }
};

// ==========================================
// Request Details Page
// ==========================================

const initRequestDetailsPage = async () => {
  const detailContainer = document.getElementById('request-detail');
  if (!detailContainer) {
    console.log('Not on Request Details page');
    return; // Not on details page
  }

  // Get request ID from URL
  const params = new URLSearchParams(window.location.search);
  const requestId = params.get('id');

  console.log('Request Details page - looking for ID:', requestId);
  console.log('Full URL:', window.location.href);
  console.log('Search string:', window.location.search);

  if (!requestId) {
    console.error('No request ID found in URL');
    detailContainer.innerHTML = `
      <div class="alert alert-danger" role="alert">
        <i class="fa-solid fa-exclamation-triangle"></i>
        <strong>Error:</strong> Request ID not found in URL. Please click a request from the browse page.
      </div>
    `;
    return;
  }

  console.log('Fetching request with ID:', requestId);
  showLoadingState('request-detail');

  const request = await fetchRequestById(requestId);
  if (!request) {
    console.error('Request not found for ID:', requestId);
    detailContainer.innerHTML = `
      <div class="alert alert-danger" role="alert">
        <i class="fa-solid fa-exclamation-triangle"></i>
        <strong>Error:</strong> Request not found or was deleted.
      </div>
    `;
    return;
  }

  const defaultImage = 'https://via.placeholder.com/600x300?text=Help+Request';
  const createdDate = new Date(request.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  detailContainer.innerHTML = `
    <div class="request-detail-hero">
      <img src="${defaultImage}" alt="${request.title}" class="detail-image">
    </div>

    <div class="request-detail-content">
      <div class="detail-header">
        <div>
          <h1 class="detail-title">${request.title}</h1>
          <p class="detail-meta">
            <small class="text-muted">
              <i class="fa-solid fa-user"></i> Posted by ${request.user?.name || 'Anonymous'}
            </small>
            <small class="text-muted ms-2">
              <i class="fa-solid fa-calendar"></i> ${createdDate}
            </small>
          </p>
        </div>
        <div class="detail-badges">
          ${getStatusBadge(request.status)}
          ${getUrgencyBadge(request.urgency)}
        </div>
      </div>

      <div class="detail-info-grid">
        <div class="detail-info-item">
          <span class="info-label">Category</span>
          <span class="info-value">${request.category}</span>
        </div>
        <div class="detail-info-item">
          <span class="info-label">Location</span>
          <span class="info-value">${request.region}, Egypt</span>
        </div>
        <div class="detail-info-item">
          <span class="info-label">Contact</span>
          <span class="info-value">${request.contactPhone || 'Not provided'}</span>
        </div>
        <div class="detail-info-item">
          <span class="info-label">Status</span>
          <span class="info-value">${request.status.charAt(0).toUpperCase() + request.status.slice(1).replace('_', ' ')}</span>
        </div>
      </div>

      <div class="detail-section">
        <h3>Description</h3>
        <p class="detail-description">${request.description}</p>
      </div>

      ${renderOffersSection(request)}

      <div class="detail-actions">
        <a href="Browse-Requests.html" class="btn btn-outline-secondary">
          <i class="fa-solid fa-arrow-left"></i> Back to Requests
        </a>
        <button class="btn btn-primary" id="help-btn">
          <i class="fa-solid fa-hand"></i> I Can Help
        </button>
      </div>
    </div>
  `;

  setupHelpButton(requestId);
};

/**
 * Render offers section
 */
const renderOffersSection = (request) => {
  if (!request.offers || request.offers.length === 0) {
    return `
      <div class="detail-section">
        <h3>Help Offers</h3>
        <p class="text-muted">No offers yet. Be the first to help!</p>
      </div>
    `;
  }

  const offersHtml = request.offers.map(offer => {
    const offerDate = new Date(offer.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });

    const statusColors = {
      'pending': 'warning',
      'accepted': 'success',
      'declined': 'danger'
    };

    return `
      <div class="offer-item">
        <div class="offer-header">
          <strong>${offer.user?.name || 'Anonymous'}</strong>
          <small class="text-muted">${offerDate}</small>
        </div>
        ${offer.message ? `<p class="offer-message">"${offer.message}"</p>` : ''}
        <span class="offer-status badge bg-${statusColors[offer.status] || 'secondary'}">
          ${offer.status.charAt(0).toUpperCase() + offer.status.slice(1)}
        </span>
      </div>
    `;
  }).join('');

  return `
    <div class="detail-section">
      <h3>Help Offers (${request.offers.length})</h3>
      <div class="offers-list">
        ${offersHtml}
      </div>
    </div>
  `;
};

/**
 * Setup help button
 */
const setupHelpButton = (requestId) => {
  const helpBtn = document.getElementById('help-btn');
  if (!helpBtn) return;

  helpBtn.addEventListener('click', () => {
    const message = prompt('Send a message with your offer to help (optional):');
    if (message !== null) {
      showNotification('✅ Your offer has been submitted! Thank you for helping.', 'success');
      // Here you would typically save the offer to the backend
      // POST /api/requests/:id/offers { message, userId }
    }
  });
};

// ==========================================
// Manage Requests Page
// ==========================================

const initManageRequestsPage = async () => {
  const container = document.getElementById('my-requests-container');
  if (!container) return; // Not on manage page

  showLoadingState('my-requests-container');

  // Fetch user's requests (you need to pass userId or fetch from auth)
  const userId = localStorage.getItem('userId') || 1;
  const requests = await fetchRequests({ userId });

  container.innerHTML = requests.map(request => createManageRequestCard(request)).join('');
};

/**
 * Create manage request card
 */
const createManageRequestCard = (request) => {
  return `
    <div class="card mb-3">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-start">
          <div class="flex-grow-1">
            <h5 class="card-title">${request.title}</h5>
            <p class="card-text text-muted">${request.description.substring(0, 100)}...</p>
            <small class="text-muted">
              <i class="fa-solid fa-location-dot"></i> ${request.region} •
              <i class="fa-solid fa-tag"></i> ${request.category} •
              <i class="fa-solid fa-info-circle"></i> ${request.urgency}
            </small>
          </div>
          <div class="text-end">
            ${getStatusBadge(request.status)}
          </div>
        </div>

        <div class="mt-3 btn-group" role="group">
          <a href="Request-Details.html?id=${request.id}" class="btn btn-sm btn-outline-primary">
            <i class="fa-solid fa-eye"></i> View
          </a>
          <button class="btn btn-sm btn-outline-info edit-btn" data-id="${request.id}">
            <i class="fa-solid fa-edit"></i> Edit
          </button>
          <button class="btn btn-sm btn-outline-danger delete-btn" data-id="${request.id}">
            <i class="fa-solid fa-trash"></i> Delete
          </button>
          <div class="btn-group" role="group">
            <button class="btn btn-sm btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">
              <i class="fa-solid fa-sliders"></i> Status
            </button>
            <ul class="dropdown-menu">
              <li><a class="dropdown-item status-update" data-id="${request.id}" data-status="approved">Approve</a></li>
              <li><a class="dropdown-item status-update" data-id="${request.id}" data-status="in_progress">In Progress</a></li>
              <li><a class="dropdown-item status-update" data-id="${request.id}" data-status="completed">Complete</a></li>
              <li><hr class="dropdown-divider"></li>
              <li><a class="dropdown-item status-update" data-id="${request.id}" data-status="rejected">Reject</a></li>
              <li><a class="dropdown-item status-update" data-id="${request.id}" data-status="cancelled">Cancel</a></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  `;
};

// ==========================================
// Event Listeners Setup
// ==========================================

const setupManageRequestsListeners = () => {
  // Delete buttons
  document.addEventListener('click', async (e) => {
    if (e.target.closest('.delete-btn')) {
      const id = e.target.closest('.delete-btn').dataset.id;
      if (confirm('Are you sure you want to delete this request?')) {
        if (await deleteRequest(id)) {
          e.target.closest('.card').remove();
        }
      }
    }
  });

  // Status update buttons
  document.addEventListener('click', async (e) => {
    if (e.target.closest('.status-update')) {
      const id = e.target.closest('.status-update').dataset.id;
      const status = e.target.closest('.status-update').dataset.status;
      if (await updateRequestStatus(id, status)) {
        // Reload the page or update the card
        location.reload();
      }
    }
  });

  // Edit buttons
  document.addEventListener('click', (e) => {
    if (e.target.closest('.edit-btn')) {
      const id = e.target.closest('.edit-btn').dataset.id;
      // Redirect to edit page (if you have one) or open a modal
      showNotification('Edit functionality coming soon', 'info');
    }
  });
};

// ==========================================
// Page Initialization
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  // Initialize based on current page
  const currentPage = window.location.pathname;

  if (currentPage.includes('Browse-Requests')) {
    initBrowseRequestsPage();
  } else if (currentPage.includes('Create-Request')) {
    initCreateRequestPage();
  } else if (currentPage.includes('Request-Details')) {
    initRequestDetailsPage();
  } else if (currentPage.includes('Manage-Help-Requests')) {
    initManageRequestsPage();
    setupManageRequestsListeners();
  }
});

// Export functions for global access if needed
window.RequestsAPI = {
  fetchRequests,
  fetchRequestById,
  createRequest,
  updateRequest,
  deleteRequest,
  updateRequestStatus,
  showNotification
};
