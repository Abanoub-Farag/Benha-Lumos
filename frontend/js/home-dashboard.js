document.addEventListener('DOMContentLoaded', async () => {

    const token = localStorage.getItem('token');

    if (!token || typeof window.apiFetch !== 'function') {
        return;
    }

    const donationsElement = document.getElementById('homeTotalDonations');
    const volunteerElement = document.getElementById('homeVolunteerActivities');
    const contributedElement = document.getElementById('homeTotalContributed');
    const activityContainer = document.getElementById('homeRecentActivity');

    try {
        const data = await window.apiFetch('/dashboard/user');

        donationsElement.textContent = data.donations?.total ?? 0;
        volunteerElement.textContent = data.volunteerApplications ?? 0;

        // Total contributed is not currently returned by the API.
        contributedElement.textContent = '—';

        const activities = data.recentActivities || [];

        activityContainer.innerHTML = '';

        if (!activities.length) {
            activityContainer.textContent = 'No recent activities yet.';
            return;
        }

        const icons = {
            donation: 'fa-gift',
            volunteer: 'fa-user-check',
            help_request: 'fa-heart'
        };

        activities.forEach(activity => {

            const item = document.createElement('article');
            item.className = 'activity-item';

            const iconBox = document.createElement('div');
            iconBox.className = 'activity-icon';

            const icon = document.createElement('i');
            icon.className = `fa-solid ${icons[activity.type] || 'fa-bell'}`;
            iconBox.appendChild(icon);

            const info = document.createElement('div');
            info.className = 'activity-info';

            const title = document.createElement('h3');
            title.textContent = activity.title || 'Activity';

            const date = document.createElement('p');
            date.textContent = formatActivityDate(activity.date);

            info.append(title, date);

            const details = document.createElement('div');
            details.className = 'activity-details';

            const status = document.createElement('span');
            status.className = `activity-status ${String(activity.status || '').toLowerCase()}`;
            status.textContent = activity.status || '';

            details.appendChild(status);
            item.append(iconBox, info, details);

            activityContainer.appendChild(item);
        });

    } catch (error) {
        console.error('Home dashboard loading error:', error);

        donationsElement.textContent = '—';
        volunteerElement.textContent = '—';
        contributedElement.textContent = '—';

        activityContainer.textContent = 'Unable to load recent activities.';
    }
});


function formatActivityDate(value) {

    if (!value) return '';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

    return date.toLocaleDateString();
}