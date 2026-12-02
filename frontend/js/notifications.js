document.addEventListener('DOMContentLoaded', () => {
    const list = document.getElementById('notificationsList');
    const loading = document.getElementById('notificationsLoading');
    const empty = document.getElementById('notificationsEmpty');
    const errorBox = document.getElementById('notificationsError');
    const errorText = document.getElementById('notificationsErrorText');

    const searchInput = document.getElementById('notificationSearch');
    const filtersContainer = document.getElementById('notificationFilters');

    const totalCount = document.getElementById('totalCount');
    const unreadCount = document.getElementById('unreadCount');
    const readCount = document.getElementById('readCount');
    const allFilterCount = document.getElementById('allFilterCount');

    const markAllBtn = document.getElementById('markAllReadBtn');
    const retryBtn = document.getElementById('retryNotificationsBtn');

    let notifications = [];
    let activeFilter = 'all';
    let searchTerm = '';

    const categoryConfig = {
        campaign: {
            label: 'Campaign',
            icon: 'fa-bullhorn',
            color: 'purple'
        },
        request: {
            label: 'Help Request',
            icon: 'fa-hand-holding-heart',
            color: 'orange'
        },
        donation: {
            label: 'Donation',
            icon: 'fa-heart',
            color: 'green'
        },
        volunteer: {
            label: 'Volunteer',
            icon: 'fa-people-group',
            color: 'blue'
        },
        message: {
            label: 'Message',
            icon: 'fa-envelope',
            color: 'teal'
        },
        system: {
            label: 'System',
            icon: 'fa-gear',
            color: 'gray'
        }
    };

    function normalizeCategory(type) {
        const value = String(type || '').toLowerCase();

        if (value.includes('campaign')) return 'campaign';
        if (value.includes('request') || value.includes('help')) return 'request';
        if (value.includes('donation')) return 'donation';
        if (value.includes('volunteer')) return 'volunteer';
        if (value.includes('message') || value.includes('comment')) return 'message';

        return 'system';
    }

    function getNotificationMessage(notification) {
        return notification.message ||
            notification.body ||
            notification.content ||
            notification.description ||
            '';
    }

    function formatTime(dateValue) {
        if (!dateValue) return 'Recently';

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return 'Recently';

        const now = new Date();
        const difference = Math.max(0, now - date);
        const minutes = Math.floor(difference / 60000);
        const hours = Math.floor(difference / 3600000);
        const days = Math.floor(difference / 86400000);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days === 1) return 'Yesterday';
        if (days < 7) return `${days} days ago`;

        return date.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    function updateStats() {
        const unread = notifications.filter(item => !item.isRead).length;
        const read = notifications.length - unread;

        totalCount.textContent = notifications.length;
        unreadCount.textContent = unread;
        readCount.textContent = read;
        allFilterCount.textContent = notifications.length;

        markAllBtn.disabled = unread === 0;
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;

        return element;
    }

    function createNotificationCard(notification) {
        const category = normalizeCategory(notification.type);
        const config = categoryConfig[category];

        const card = createElement(
            'article',
            `notification-card ${notification.isRead ? 'is-read' : 'is-unread'}`
        );

        card.dataset.id = notification.id;

        const icon = createElement('div', `notification-icon ${config.color}`);
        const iconElement = createElement('i', `fa-solid ${config.icon}`);
        icon.appendChild(iconElement);

        const content = createElement('div', 'notification-content');

        const top = createElement('div', 'notification-card-top');

        const title = createElement(
            'h3',
            'notification-title',
            notification.title || 'Notification'
        );

        const categoryBadge = createElement(
            'span',
            'notification-category',
            config.label
        );

        top.append(title, categoryBadge);

        const message = createElement(
            'p',
            'notification-message',
            getNotificationMessage(notification)
        );

        const footer = createElement('div', 'notification-card-footer');

        const time = createElement('span', 'notification-time');
        const clockIcon = createElement('i', 'fa-regular fa-clock');
        time.append(clockIcon, document.createTextNode(
            ` ${formatTime(notification.createdAt)}`
        ));

        const actions = createElement('div', 'notification-actions');

        if (!notification.isRead) {
            const readButton = createElement('button', 'notification-action-btn');
            readButton.type = 'button';
            readButton.title = 'Mark as read';

            const checkIcon = createElement('i', 'fa-solid fa-check');
            readButton.appendChild(checkIcon);

            readButton.addEventListener('click', () => {
                markAsRead(notification.id);
            });

            actions.appendChild(readButton);
        }

        const deleteButton = createElement('button', 'notification-action-btn delete-action');
        deleteButton.type = 'button';
        deleteButton.title = 'Delete notification';

        const deleteIcon = createElement('i', 'fa-regular fa-trash-can');
        deleteButton.appendChild(deleteIcon);

        deleteButton.addEventListener('click', () => {
            deleteNotification(notification.id);
        });

        actions.appendChild(deleteButton);

        footer.append(time, actions);
        content.append(top, message, footer);

        card.append(icon, content);

        if (!notification.isRead) {
            const unreadDot = createElement('span', 'unread-indicator');
            unreadDot.title = 'Unread';
            card.appendChild(unreadDot);
        }

        return card;
    }

    function getFilteredNotifications() {
        return notifications.filter(notification => {
            const category = normalizeCategory(notification.type);

            const matchesFilter =
                activeFilter === 'all' ||
                (activeFilter === 'unread' && !notification.isRead) ||
                category === activeFilter;

            const searchableText = [
                notification.title,
                getNotificationMessage(notification),
                notification.type
            ].join(' ').toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            return matchesFilter && matchesSearch;
        });
    }

    function renderNotifications() {
        list.replaceChildren();

        const filtered = getFilteredNotifications();

        filtered.forEach(notification => {
            list.appendChild(createNotificationCard(notification));
        });

        empty.hidden = filtered.length !== 0;
        list.hidden = filtered.length === 0;
    }

    function showError(message) {
        errorText.textContent = message || 'Something went wrong.';
        errorBox.hidden = false;
        loading.hidden = true;
        list.hidden = true;
        empty.hidden = true;
    }

    async function loadNotifications() {
        loading.hidden = false;
        errorBox.hidden = true;
        empty.hidden = true;
        list.hidden = true;

        try {
            const response = await window.apiFetch('/notifications');

            const data = response?.data ?? response;

            notifications = Array.isArray(data)
                ? data
                : Array.isArray(data?.notifications)
                    ? data.notifications
                    : [];

            notifications.sort(
                (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            );

            updateStats();
            renderNotifications();

            loading.hidden = true;
        } catch (error) {
            console.error('Notifications loading error:', error);
            showError(error.message || 'Could not connect to the server.');
        }
    }

    async function markAsRead(id) {
        try {
            await window.apiFetch(`/notifications/${id}/read`, {
                method: 'PATCH'
            });

            const notification = notifications.find(item => item.id === id);

            if (notification) {
                notification.isRead = true;
            }

            updateStats();
            renderNotifications();
        } catch (error) {
            console.error('Mark notification as read error:', error);
            alert('Could not update this notification.');
        }
    }

    async function markAllAsRead() {
        const unread = notifications.filter(item => !item.isRead);

        if (!unread.length) return;

        markAllBtn.disabled = true;

        try {
            await window.apiFetch('/notifications/read-all', {
                method: 'PATCH'
            });

            notifications.forEach(item => {
                item.isRead = true;
            });

            updateStats();
            renderNotifications();
        } catch (error) {
            console.error('Mark all notifications as read error:', error);
            alert('Could not mark all notifications as read.');
            markAllBtn.disabled = false;
        }
    }

    async function deleteNotification(id) {
        try {
            await window.apiFetch(`/notifications/${id}`, {
                method: 'DELETE'
            });

            notifications = notifications.filter(
                item => item.id !== id
            );

            updateStats();
            renderNotifications();
        } catch (error) {
            console.error('Delete notification error:', error);
            alert('Could not delete this notification.');
        }
    }

    filtersContainer.addEventListener('click', event => {
        const button = event.target.closest('[data-filter]');

        if (!button) return;

        activeFilter = button.dataset.filter;

        filtersContainer.querySelectorAll('.notification-filter')
            .forEach(filter => filter.classList.remove('active'));

        button.classList.add('active');

        renderNotifications();
    });

    searchInput.addEventListener('input', event => {
        searchTerm = event.target.value.trim().toLowerCase();
        renderNotifications();
    });

    markAllBtn.addEventListener('click', markAllAsRead);
    retryBtn.addEventListener('click', loadNotifications);

    loadNotifications();
});