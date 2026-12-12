/**
 * Lumos Authentication Utility
 */

const auth = {

    // ------------------------------------------
    // GET CURRENT USER
    // ------------------------------------------

    getUser() {
        try {
            const user = localStorage.getItem("user");
            return user ? JSON.parse(user) : null;
        } catch (error) {
            return null;
        }
    },

    // ------------------------------------------
    // GET TOKEN
    // ------------------------------------------

    getToken() {
        return typeof localStorage !== "undefined"
            ? localStorage.getItem("token")
            : null;
    },

    redirectToDashboard(user, successMessage = null) {
        const dashboardUrl = user?.role === "admin"
            ? "/html/dashboard/admin-dashboard.html"
            : "/html/dashboard/dashboard.html";

        if (successMessage) {
            sessionStorage.setItem("authSuccessMessage", successMessage);
        }

        window.location.href = dashboardUrl;
    },

    showPendingMessage() {
        const message = sessionStorage.getItem("authSuccessMessage");
        if (!message || typeof document === "undefined") return;

        sessionStorage.removeItem("authSuccessMessage");

        const notice = document.createElement("div");
        notice.setAttribute("role", "status");
        notice.textContent = message;
        notice.style.cssText = "position:fixed;top:24px;right:24px;z-index:10000;max-width:calc(100vw - 48px);padding:14px 20px;border-radius:10px;background:#147b69;color:#fff;font:600 15px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(15,23,42,.2)";
        document.body.appendChild(notice);

        window.setTimeout(() => notice.remove(), 4000);
    },

    // ------------------------------------------
    // CHECK AUTHENTICATION
    // ------------------------------------------

    isAuthenticated() {
        const token = this.getToken();

        if (!token) return false;

        try {
            const payload = token.split(".")[1];

            // Allow opaque tokens; the API validates them.
            if (!payload) return true;

            const normalizedPayload = payload
                .replace(/-/g, "+")
                .replace(/_/g, "/");

            const claims = JSON.parse(atob(normalizedPayload));

            if (claims.exp && claims.exp * 1000 <= Date.now()) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                return false;
            }

        } catch (error) {
            // Server-side validation remains authoritative.
        }

        return true;
    },

    // ------------------------------------------
    // LOGIN
    // ------------------------------------------

    async login(email, password) {
        const result = await apiFetch("/auth/login", {
            method: "POST",
            body: { email, password }
        });

        if (result?.data) {
            const { token, user } = result.data;

            if (token) {
                localStorage.setItem("token", token);
            }

            if (user) {
                localStorage.setItem("user", JSON.stringify({
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }));
            }

            if (token && user) {
                this.redirectToDashboard(user);
            }

            return result.data;
        }

        throw new Error(result?.message || "Login failed");
    },

    // ------------------------------------------
    // REGISTER
    // ------------------------------------------

    async register(userData) {
        const result = await apiFetch("/auth/register", {
            method: "POST",
            body: userData
        });

        if (result?.data) {
            const { token, user } = result.data;

            if (token) {
                localStorage.setItem("token", token);
            }

            if (user) {
                localStorage.setItem("user", JSON.stringify({
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }));
            }

            if (token && user) {
                this.redirectToDashboard(user, "Account created successfully.");
            }

            return result.data;
        }

        throw new Error(result?.message || "Registration failed");
    },

    // ------------------------------------------
    // LOGOUT
    // ------------------------------------------

    async logout() {
        try {
            if (this.getToken()) {
                await apiFetch("/auth/logout", {
                    method: "POST"
                });
            }
        } catch (error) {
            console.warn("Logout API call failed:", error);
        } finally {
            localStorage.removeItem("token");
            localStorage.removeItem("user");

            const loginUrl = typeof getLoginUrl === "function"
                ? getLoginUrl()
                : "../public pages/lumos-login.html";

            window.location.href = loginUrl;
        }
    },

    // ------------------------------------------
    // REQUIRE AUTHENTICATION
    // ------------------------------------------

    requireAuth() {
        if (typeof window === "undefined") return false;

        const page = decodeURIComponent(window.location.pathname)
            .toLowerCase()
            .split("/")
            .pop()
            .replace(/\.html$/, "");

        const publicPages = [
            "lumos-home",
            "lumos-login",
            "lumos-signup",
            "lumos-reset-password"
        ];

        if (publicPages.includes(page)) {
            return true;
        }

        if (!this.isAuthenticated()) {
            const next =
                `${window.location.pathname}${window.location.search}${window.location.hash}`;

            if (typeof window.redirectToLogin === "function") {
                window.redirectToLogin();
            } else {
                const loginUrl = typeof getLoginUrl === "function"
                    ? getLoginUrl()
                    : "../public pages/lumos-login.html";

                const target = new URL(loginUrl, window.location.href);
                target.searchParams.set("next", next);

                window.location.href = target.href;
            }

            return false;
        }

        return true;
    },

    // ------------------------------------------
    // REQUIRE SPECIFIC ROLE
    // ------------------------------------------

    requireRole(role) {
        if (!this.requireAuth()) return false;

        const user = this.getUser();

        if (!user || user.role !== role) {
            alert(`Access denied. ${role} privileges required.`);

            let target;

            if (window.location.pathname.toLowerCase().includes("/requests/")) {
                target = "/html/requests/Browse-Requests.html";
            } else {
                target = "/html/dashboard/dashboard.html";
            }

            window.location.href = target;

            return false;
        }

        return true;
    },

    // ------------------------------------------
    // UPDATE SIDEBAR BASED ON USER ROLE
    // ------------------------------------------

    updateSidebarRole() {
        const user = this.getUser();
        const role = user?.role?.toLowerCase();

        if (role !== "admin" && role !== "user") return;

        document.querySelectorAll("[data-role]").forEach(element => {
            element.hidden = element.dataset.role !== role;
        });

        const navigation = document.getElementById("sidebarNavigation");

        if (navigation) {
            navigation.setAttribute(
                "aria-label",
                role === "admin" ? "Admin navigation" : "User navigation"
            );
        }
    }
};

// ------------------------------------------
// EXPOSE AUTH GLOBALLY
// ------------------------------------------

if (typeof window !== "undefined") {
    window.auth = auth;
    window.requireAuth = () => auth.requireAuth();
    window.requireRole = (role) => auth.requireRole(role);

    auth.updateSidebarRole();
    auth.showPendingMessage();
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = auth;
}
