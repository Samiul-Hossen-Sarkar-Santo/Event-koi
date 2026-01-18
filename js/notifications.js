// User Notifications Handler
// This script handles the notification bell functionality for users and organizers

document.addEventListener('DOMContentLoaded', function() {
    const notificationBell = document.getElementById('notificationBell');
    const notificationDropdown = document.getElementById('notificationDropdown');
    const notificationCount = document.getElementById('notificationCount');
    const notificationList = document.getElementById('notificationList');
    const markAllReadBtn = document.getElementById('markAllReadBtn');

    if (!notificationBell) return;

    // Toggle dropdown
    notificationBell.addEventListener('click', function(e) {
        e.stopPropagation();
        notificationDropdown.classList.toggle('hidden');
        if (!notificationDropdown.classList.contains('hidden')) {
            loadNotifications();
        }
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
        if (!notificationDropdown.contains(e.target) && e.target !== notificationBell) {
            notificationDropdown.classList.add('hidden');
        }
    });

    // Mark all as read
    if (markAllReadBtn) {
        markAllReadBtn.addEventListener('click', async function() {
            try {
                const response = await fetch('/users/notifications/read-all', {
                    method: 'PUT',
                    credentials: 'include'
                });
                if (response.ok) {
                    loadNotifications();
                    updateNotificationCount();
                }
            } catch (error) {
                console.error('Error marking all as read:', error);
            }
        });
    }

    // Load notifications
    async function loadNotifications() {
        try {
            const response = await fetch('/users/notifications', {
                credentials: 'include'
            });

            if (!response.ok) throw new Error('Failed to load notifications');

            const { notifications, unreadCount } = await response.json();

            // Update count badge
            updateCountBadge(unreadCount);

            // Render notifications
            if (notifications.length === 0) {
                notificationList.innerHTML = '<div class="p-4 text-center text-gray-500">No notifications</div>';
                return;
            }

            notificationList.innerHTML = notifications.map(notif => {
                const timeAgo = formatTimeAgo(notif.createdAt);
                const priorityColor = getPriorityColor(notif.priority);
                const unreadClass = notif.isRead ? 'bg-white' : 'bg-blue-50';

                return `
                    <div class="p-3 border-b hover:bg-gray-50 cursor-pointer ${unreadClass}" 
                         onclick="markNotificationRead('${notif._id}')">
                        <div class="flex items-start gap-2">
                            <div class="w-2 h-2 rounded-full mt-2 ${priorityColor}"></div>
                            <div class="flex-1 min-w-0">
                                <p class="font-medium text-sm text-gray-800 truncate">${notif.title}</p>
                                <p class="text-xs text-gray-600 line-clamp-2">${notif.message}</p>
                                <p class="text-xs text-gray-400 mt-1">${timeAgo}</p>
                            </div>
                            ${!notif.isRead ? '<span class="w-2 h-2 bg-blue-500 rounded-full"></span>' : ''}
                        </div>
                    </div>
                `;
            }).join('');
        } catch (error) {
            console.error('Error loading notifications:', error);
            notificationList.innerHTML = '<div class="p-4 text-center text-red-500">Error loading notifications</div>';
        }
    }

    // Mark single notification as read
    window.markNotificationRead = async function(notificationId) {
        try {
            await fetch(`/users/notifications/${notificationId}/read`, {
                method: 'PUT',
                credentials: 'include'
            });
            loadNotifications();
            updateNotificationCount();
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    // Update notification count badge
    async function updateNotificationCount() {
        try {
            const response = await fetch('/users/notifications/count', {
                credentials: 'include'
            });
            if (response.ok) {
                const { unreadCount } = await response.json();
                updateCountBadge(unreadCount);
            }
        } catch (error) {
            console.error('Error fetching notification count:', error);
        }
    }

    function updateCountBadge(count) {
        if (count > 0) {
            notificationCount.textContent = count > 99 ? '99+' : count;
            notificationCount.classList.remove('hidden');
        } else {
            notificationCount.classList.add('hidden');
        }
    }

    function formatTimeAgo(date) {
        if (!date) return '';
        const now = new Date();
        const diffMs = now - new Date(date);
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        return new Date(date).toLocaleDateString();
    }

    function getPriorityColor(priority) {
        const colors = {
            info: 'bg-blue-500',
            success: 'bg-green-500',
            warning: 'bg-yellow-500',
            urgent: 'bg-red-500'
        };
        return colors[priority] || colors.info;
    }

    // Initial count load
    updateNotificationCount();

    // Poll for new notifications every 60 seconds
    setInterval(updateNotificationCount, 60000);
});
