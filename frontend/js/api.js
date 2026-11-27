/**
 * Lumos Shared API Utility
 */

const API_BASE_URL = (typeof window !== 'undefined' && window.LUMOS_CONFIG?.API_BASE_URL)
  || (typeof window !== 'undefined' && window.location.protocol !== 'file:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
    ? `${window.location.protocol}//${window.location.hostname}:5000/api`
    : 'http://localhost:5000/api');
let authRedirectStarted = false;

/**
 * Helper to determine the relative path to lumos-login.html
 */
function getLoginUrl() {
  if (typeof window === 'undefined') return '/html/public pages/lumos-login.html';
  const path = decodeURIComponent(window.location.pathname).toLowerCase();
  if (path.includes('/public pages/')) {
    return 'lumos-login.html';
  }
  if (path.includes('/html/')) {
    return '../public pages/lumos-login.html';
  }
  return 'html/public pages/lumos-login.html';
}

function getSafeNextUrl() {
  if (typeof window === 'undefined') return '/html/requests/Browse-Requests.html';
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

function redirectToLogin() {
  if (typeof window === 'undefined') return;
  if (isPublicAuthPage()) return;
  if (authRedirectStarted) return;
  authRedirectStarted = true;
  const loginUrl = new URL(getLoginUrl(), window.location.href);
  loginUrl.searchParams.set('next', getSafeNextUrl());
  loginUrl.searchParams.set('reason', 'session-expired');
  window.location.href = loginUrl.href;
}

function isPublicAuthPage() {
  if (typeof window === 'undefined') return false;
  const file = decodeURIComponent(window.location.pathname)
    .toLowerCase()
    .split('/')
    .pop()
    .replace(/\.html$/, '');
  return ['lumos-login', 'lumos-signup', 'lumos-reset-password'].includes(file);
}

/**
 * Fetch wrapper for Lumos API
 * @param {string} path - Endpoint path or full URL
 * @param {RequestInit} [options={}] - Fetch options
 * @returns {Promise<any>}
 */
async function apiFetch(path, options = {}) {
  const url = path.startsWith('http://') || path.startsWith('https://')
    ? path
    : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;

  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = {
    ...(options.headers || {})
  };

  if (!isFormData && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json';
  }

  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const fetchOptions = {
    ...options,
    headers
  };

  // Do not let the browser send a stale header when a caller explicitly clears auth.
  if (options.headers && Object.prototype.hasOwnProperty.call(options.headers, 'Authorization')) {
    fetchOptions.headers.Authorization = options.headers.Authorization;
  }

  if (
    fetchOptions.body &&
    typeof fetchOptions.body === 'object' &&
    !isFormData
  ) {
    fetchOptions.body = JSON.stringify(fetchOptions.body);
  }

  let response;

try {
    response = await fetch(url, {
        ...fetchOptions,
        signal: fetchOptions.signal || AbortSignal.timeout(15000)
    });
} catch (error) {
    if (error.name === 'TimeoutError') {
        throw new Error('API request timed out. Check if the backend is running.');
    }

    if (error.name === 'AbortError') {
        throw new Error('API request was cancelled.');
    }

    throw new Error(
        `Cannot connect to the API (${url}). Check the backend and network connection.`
    );
}

  let data = null;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch (e) {
      data = null;
    }
  } else {
    try {
      const text = await response.text();
      data = text ? JSON.parse(text) : null;
    } catch (e) {
      // not JSON
    }
  }

  if (response.status === 401) {
    const isAuthEndpoint = typeof path === 'string' && (path.includes('/auth/login') || path.includes('/auth/register'));
    if (typeof localStorage !== 'undefined') {
      // Login requests may be retried while the user still has a prior session.
      // Only discard that session after a protected endpoint rejects its token.
      if (!isAuthEndpoint) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }

    const isAuthPage = isPublicAuthPage();

    if (!isAuthEndpoint && !isAuthPage && typeof window !== 'undefined') {
      redirectToLogin();
    }
  }

  if (!response.ok) {
    const errorMsg = data?.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    error.errors = data?.errors;
    throw error;
  }

  return data;
}

if (typeof window !== 'undefined') {
  window.API_BASE_URL = API_BASE_URL;
  window.apiFetch = apiFetch;
  window.getLoginUrl = getLoginUrl;
  window.redirectToLogin = redirectToLogin;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { API_BASE_URL, apiFetch, getLoginUrl, redirectToLogin };
}
