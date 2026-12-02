document.addEventListener('DOMContentLoaded', async () => {
    const nameElements = [
        document.getElementById('adminName'),
        document.getElementById('infoName')
    ];

    const emailElements = [
        document.getElementById('adminEmail'),
        document.getElementById('infoEmail')
    ];

    const phoneElement = document.getElementById('infoPhone');
    const joinedElement = document.getElementById('infoJoined');
    const statusElement = document.querySelector('.profile-status');

    // LOGOUT
    const logoutButton = document.getElementById('adminLogoutBtn');

    logoutButton?.addEventListener('click', async () => {
        const confirmed = confirm('Are you sure you want to log out?');

        if (!confirmed) return;

        if (!window.auth?.logout) {
            alert('Logout service is not available.');
            return;
        }

        logoutButton.disabled = true;
        logoutButton.innerHTML =
            '<i class="fa-solid fa-spinner fa-spin"></i> Logging out...';

        await window.auth.logout();
    });

    const showError = (message) => {
        const hero = document.querySelector('.admin-profile-hero');

        if (hero) {
            let error = hero.querySelector('.profile-load-error');

            if (!error) {
                error = document.createElement('p');
                error.className = 'profile-load-error';
                error.style.cssText =
                    'color:#ffe0e0;margin:12px 0 0;font-size:13px;';

                hero.querySelector('.profile-hero-info')?.append(error);
            }

            error.textContent = message;
        }
    };

    try {
        if (!window.apiFetch) {
            throw new Error('API connection is not available.');
        }

        const response = await window.apiFetch('/profile/me');
        const profile = response?.data ?? response;

        if (!profile || !profile.id) {
            throw new Error('Invalid profile data received.');
        }

        // Name
        nameElements.forEach(element => {
            if (element) {
                element.textContent = profile.name || 'Not provided';
            }
        });

        // Email
        emailElements.forEach(element => {
            if (element) {
                element.textContent = profile.email || 'Not provided';
            }
        });

        // Phone
        if (phoneElement) {
            phoneElement.textContent = profile.phone || 'Not provided';
        }

        // Joining date
        if (joinedElement) {
            joinedElement.textContent = profile.createdAt
                ? new Date(profile.createdAt).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                })
                : 'Not available';
        }

        // Account status
        if (statusElement) {
            const active = profile.isActive === true;
            const dot = statusElement.querySelector('span');

            statusElement.lastChild.textContent = active
                ? ' Active Account'
                : ' Inactive Account';

            if (dot) {
                dot.style.background = active ? '#70e69a' : '#ff7777';
            }

            statusElement.style.color = active ? '#d8f5df' : '#ffe0e0';
        }

    } catch (error) {
        console.error('Admin profile loading error:', error);
        showError(`Profile could not be loaded: ${error.message}`);
    }
});