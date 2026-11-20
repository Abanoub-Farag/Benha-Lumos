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
    return localStorage.getItem('token');
  },

  /**
   * Check if user is logged in
   * @returns {boolean}
   */
  isAuthenticated() {
    return !!this.getToken();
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
    if (!this.isAuthenticated()) {
      const loginUrl = typeof getLoginUrl === 'function' ? getLoginUrl() : '../public pages/lumos-login.html';
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `${loginUrl}?next=${next}`;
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
      window.location.href = 'Browse-Requests.html';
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
