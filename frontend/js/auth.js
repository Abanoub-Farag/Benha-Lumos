/**
 * Lumos Authentication Utility
 */

const auth = {
  /**
   * Get current stored user object
   * @returns {{ id: number, name: string, email: string, role: string } | null}
   */
  getUser() {
    try {
      const u = localStorage.getItem('user');
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  },

  /**
   * Get current stored auth token
   * @returns {string | null}
   */
  getToken() {
    return typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
  },

  /**
   * Check if user is logged in
   * @returns {boolean}
   */
  isAuthenticated() {
    const token = this.getToken();
    if (!token) return false;
    try {
      const payload = token.split('.')[1];
      if (!payload) return true; // Let the API validate opaque/non-JWT tokens.
      const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
      if (claims.exp && claims.exp * 1000 <= Date.now()) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        return false;
      }
    } catch (error) {
      // Leave server-side token validation authoritative if token decoding fails.
    }
    return true;
  },

  /**
   * Log in user with credentials
   */
  async login(email, password) {
    const result = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email, password }
    });

    if (result && result.data) {
      const { token, user } = result.data;
      if (token) localStorage.setItem('token', token);
      if (user) {
        localStorage.setItem('user', JSON.stringify({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }));
      }
      return result.data;
    }
    throw new Error(result?.message || 'Login failed');
  },

  /**
   * Register new user
   */
  async register(userData) {
    const result = await apiFetch('/auth/register', {
      method: 'POST',
      body: userData
    });

    if (result && result.data) {
      const { token, user } = result.data;
      if (token) localStorage.setItem('token', token);
      if (user) {
        localStorage.setItem('user', JSON.stringify({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }));
      }
      return result.data;
    }
    throw new Error(result?.message || 'Registration failed');
  },

  /**
   * Log out current user
   */
  async logout() {
    try {
      if (this.getToken()) {
        await apiFetch('/auth/logout', { method: 'POST' });
      }
    } catch (e) {
      console.warn('Logout API call failed:', e);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      const loginUrl = typeof getLoginUrl === 'function' ? getLoginUrl() : '../public pages/lumos-login.html';
      window.location.href = loginUrl;
    }
  },

  /**
   * Guard for requiring authentication
   * Redirects to login page if unauthenticated
   */
  requireAuth() {
    if (typeof window !== 'undefined') {
      const page = decodeURIComponent(window.location.pathname).toLowerCase().split('/').pop().replace(/\.html$/, '');
      if (['lumos-login', 'lumos-signup', 'lumos-reset-password'].includes(page)) return false;
    }
    if (!this.isAuthenticated()) {
      const next = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (typeof window.redirectToLogin === 'function') {
        window.redirectToLogin();
      } else {
        const loginUrl = typeof getLoginUrl === 'function' ? getLoginUrl() : '../public pages/lumos-login.html';
        const target = new URL(loginUrl, window.location.href);
        target.searchParams.set('next', next);
        window.location.href = target.href;
      }
      return false;
    }
    return true;
  },

  /**
   * Guard for requiring a specific role (e.g. 'admin')
   */
  requireRole(role) {
    if (!this.requireAuth()) return false;
    const user = this.getUser();
    if (!user || user.role !== role) {
      alert(`Access denied. ${role} privileges required.`);
      const target = window.location.pathname.includes('/requests/')
        ? 'Browse-Requests.html'
        : '../requests/Browse-Requests.html';
      window.location.href = target;
      return false;
    }
    return true;
  }
};

if (typeof window !== 'undefined') {
  window.auth = auth;
  window.requireAuth = () => auth.requireAuth();
  window.requireRole = (role) => auth.requireRole(role);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = auth;
}
