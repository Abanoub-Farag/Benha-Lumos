document.addEventListener('DOMContentLoaded', async () => {
    const statNumbers = document.querySelectorAll('.stat-card .stat-number');
    const activitiesContainer = document.getElementById('recentActivities');

    // Avoid errors if the shared API utility is not loaded.
    if (typeof window.apiFetch !== 'function') {
        console.error('API utility is not loaded.');
        return;
    }

    // Show loading state.
    statNumbers.forEach(element => {
        element.textContent = '...';
    });

    try {
        const data = await window.apiFetch('/dashboard/user');

        // Update dashboard statistics.
        const stats = [
            data.donations?.total ?? 0,
            data.helpRequests?.total ?? 0,
            data.volunteerApplications ?? 0,
            data.ongoingCampaigns ?? 0
        ];

        statNumbers.forEach((element, index) => {
            element.textContent = stats[index];
        });

        // Update recent activities.
        if (!activitiesContainer) return;

        const activities = data.recentActivities || [];

        if (activities.length === 0) {
            activitiesContainer.innerHTML =
                '<p class="empty-activities">No recent activities yet.</p>';
            return;
        }

        const activityConfig = {
            donation: {
                icon: 'fa-gift',
                color: 'green',
                prefix: 'You made a donation: '
            },
            volunteer: {
                icon: 'fa-user-check',
                color: 'blue',
                prefix: 'Volunteer application: '
            },
            help_request: {
                icon: 'fa-heart',
                color: 'yellow',
                prefix: 'Help request: '
            }
        };

        activitiesContainer.innerHTML = '';

        activities.forEach(activity => {
            const config = activityConfig[activity.type] || {
                icon: 'fa-bell',
                color: 'blue',
                prefix: ''
            };

            const item = document.createElement('div');
            item.className = 'panel-item';

            const iconBox = document.createElement('div');
            iconBox.className = `icon-box small ${config.color}`;

            const icon = document.createElement('i');
            icon.className = `fa-solid ${config.icon}`;
            iconBox.appendChild(icon);

            const content = document.createElement('div');

            const title = document.createElement('p');
            title.className = 'item-title';
            title.textContent = config.prefix + (activity.title || 'Activity');

            const time = document.createElement('p');
            time.className = 'item-time';
            time.textContent = formatActivityDate(activity.date);

            content.append(title, time);
            item.append(iconBox, content);

            activitiesContainer.appendChild(item);
        });
    } catch (error) {
        console.error('Failed to load user dashboard:', error);

        statNumbers.forEach(element => {
            element.textContent = '—';
        });

        if (activitiesContainer) {
            activitiesContainer.innerHTML =
                '<p class="empty-activities">Could not load recent activities.</p>';
        }
    }
});

function formatActivityDate(dateValue) {
    if (!dateValue) return '';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return '';

    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

    return date.toLocaleDateString();
}