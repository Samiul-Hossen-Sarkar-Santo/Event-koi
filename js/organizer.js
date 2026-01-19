// This script handles the interactive elements on the organizer dashboard.

// Verify organizer access IMMEDIATELY before anything else loads
(async function verifyOrganizerAccess() {
    try {
        const response = await fetch('/auth/check', { credentials: 'include' });
        const data = await response.json();
        
        if (!data.authenticated || data.userRole !== 'organizer') {
            // Show access denied and redirect
            document.body.innerHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; background: #f3f4f6; font-family: system-ui, sans-serif;">
                    <div style="text-align: center; padding: 3rem; background: white; border-radius: 1rem; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                        <div style="font-size: 5rem; color: #7c3aed; margin-bottom: 1rem;">🚫</div>
                        <h1 style="font-size: 2rem; color: #7c3aed; margin-bottom: 0.5rem;">Access Denied</h1>
                        <p style="color: #6b7280; margin-bottom: 1.5rem;">You don't have permission to access the organizer dashboard.</p>
                        <a href="/" style="display: inline-block; padding: 0.75rem 2rem; background: #7c3aed; color: white; border-radius: 0.5rem; text-decoration: none; font-weight: 600;">Go to Homepage</a>
                    </div>
                </div>
            `;
            return; // Stop execution
        }
    } catch (error) {
        console.error('Auth check failed:', error);
        window.location.href = '/login_signup.html';
        return;
    }
})();

document.addEventListener('DOMContentLoaded', function() {
    
    // Check organizer authentication first
    checkOrganizerAuth();
    
    // Load dashboard data on page load
    loadDashboardData();
    loadMyEvents();
    loadSponsorInquiries();
    loadQuestions();
    loadNotices();
    loadRecentActivity();
    
    // Initialize charts after a small delay to ensure DOM is ready
    setTimeout(() => {
        initializeCharts();
    }, 500);
    
    // Organizer Events Search and Filter Variables
    let allOrganizerEvents = { active: [], suspended: [], past: [] };
    let filteredOrganizerEvents = { active: [], suspended: [], past: [] };
    
    // Initialize Organizer Events Search and Filter
    function initializeOrganizerEventsSearch() {
        const searchInput = document.getElementById('organizer-events-search');
        const categoryFilter = document.getElementById('organizer-events-category-filter');
        const statusFilter = document.getElementById('organizer-events-status-filter');
        const clearButton = document.getElementById('organizer-events-clear-filter');
        
        if (searchInput) {
            searchInput.addEventListener('input', debounce(filterOrganizerEvents, 300));
        }
        
        if (categoryFilter) {
            categoryFilter.addEventListener('change', filterOrganizerEvents);
        }
        
        if (statusFilter) {
            statusFilter.addEventListener('change', filterOrganizerEvents);
        }
        
        if (clearButton) {
            clearButton.addEventListener('click', clearOrganizerEventsFilters);
        }
    }
    
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    function filterOrganizerEvents() {
        const searchQuery = document.getElementById('organizer-events-search')?.value.toLowerCase() || '';
        const categoryFilter = document.getElementById('organizer-events-category-filter')?.value || 'all';
        const statusFilter = document.getElementById('organizer-events-status-filter')?.value || 'all';
        
        // Filter each event category
        ['active', 'suspended', 'past'].forEach(status => {
            filteredOrganizerEvents[status] = allOrganizerEvents[status].filter(event => {
                // Search filter
                const matchesSearch = searchQuery === '' || 
                    event.title.toLowerCase().includes(searchQuery) ||
                    event.category.toLowerCase().includes(searchQuery) ||
                    event.location.toLowerCase().includes(searchQuery) ||
                    (event.description && event.description.toLowerCase().includes(searchQuery));
                
                // Category filter
                const matchesCategory = categoryFilter === 'all' || event.category === categoryFilter;
                
                return matchesSearch && matchesCategory;
            });
        });
        
        // If status filter is applied, show only events from that status
        let eventsToShow;
        if (statusFilter === 'all') {
            eventsToShow = filteredOrganizerEvents;
        } else {
            eventsToShow = {
                active: statusFilter === 'active' ? filteredOrganizerEvents.active : [],
                suspended: statusFilter === 'suspended' ? filteredOrganizerEvents.suspended : [],
                past: statusFilter === 'past' ? filteredOrganizerEvents.past : []
            };
        }
        
        // Update the display
        updateEventsDisplay(eventsToShow);
    }
    
    function clearOrganizerEventsFilters() {
        document.getElementById('organizer-events-search').value = '';
        document.getElementById('organizer-events-category-filter').value = 'all';
        document.getElementById('organizer-events-status-filter').value = 'all';
        
        // Reset to show all events
        filteredOrganizerEvents = { ...allOrganizerEvents };
        updateEventsDisplay(filteredOrganizerEvents);
    }
    
    // ==================== AUTHENTICATION ====================
    
    async function checkOrganizerAuth() {
        try {
            const response = await fetch('/auth/check', {
                credentials: 'include'
            });
            
            if (!response.ok) {
                console.warn('Authentication failed, loading demo data');
                loadFallbackData();
                return;
            }
            
            const authData = await response.json();
            if (!authData.authenticated || authData.userRole !== 'organizer') {
                console.warn('User not authorized as organizer, loading demo data');
                loadFallbackData();
                return;
            }
            
            // Update UI with user info
            if (authData.user) {
                updateUserInfo(authData.user);
            }
            
        } catch (error) {
            console.error('Error checking organizer auth:', error);
            loadFallbackData();
        }
    }
    
    function updateUserInfo(user) {
        // Update user name and email in the dashboard
        const userNameElements = document.querySelectorAll('[data-user-name]');
        const userEmailElements = document.querySelectorAll('[data-user-email]');
        const userInitialElements = document.querySelectorAll('[data-user-initial]');
        
        userNameElements.forEach(el => el.textContent = user.name || user.username || 'Organizer');
        userEmailElements.forEach(el => el.textContent = user.email || 'organizer@example.com');
        userInitialElements.forEach(el => {
            const name = user.name || user.username || 'O';
            el.textContent = name.charAt(0).toUpperCase();
        });
    }

    // --- Main Tab Switching (My Events, Analytics, etc.) ---
    const mainTabButtons = document.querySelectorAll('.org-tab-btn');
    const mainTabContents = document.querySelectorAll('.org-tab-content');

    mainTabButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            mainTabButtons.forEach(button => button.classList.remove('active-tab'));
            this.classList.add('active-tab');
            
            mainTabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === tabId) {
                    content.classList.add('active');
                }
            });
            
            // Load data based on active tab
            if (tabId === 'analytics') {
                initCharts();
            } else if (tabId === 'events') {
                loadMyEvents();
            } else if (tabId === 'inquiries') {
                loadSponsorInquiries();
            } else if (tabId === 'questions') {
                loadQuestions();
            } else if (tabId === 'notices') {
                loadNotices();
            }
        });
    });

    // --- Nested Event Management Tab Switching (Active, Pending, etc.) ---
    const eventMgmtTabButtons = document.querySelectorAll('.event-mgmt-tab-btn');
    const eventMgmtTabContents = document.querySelectorAll('.event-mgmt-tab-content');

    eventMgmtTabButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const eventTabId = this.getAttribute('data-tab');
            
            eventMgmtTabButtons.forEach(button => {
                button.classList.remove('bg-purple-600', 'text-white');
                button.classList.add('bg-gray-200', 'text-gray-700', 'hover:bg-gray-300');
            });
            this.classList.remove('bg-gray-200', 'text-gray-700', 'hover:bg-gray-300');
            this.classList.add('bg-purple-600', 'text-white');
            
            eventMgmtTabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === eventTabId) {
                    content.classList.add('active');
                }
            });
        });
    });

    // --- Logout Button ---
    const logoutBtn = document.getElementById('logoutBtn');
    if(logoutBtn) {
        logoutBtn.addEventListener('click', async function() {
            try {
                const response = await fetch('/auth/logout', {
                    method: 'POST',
                    credentials: 'include'
                });

                if (response.ok) {
                    // Clear localStorage and redirect
                    localStorage.removeItem('userSession');
                    localStorage.removeItem('organizerSession');
                    localStorage.removeItem('adminSession');
                    localStorage.removeItem('user');
                    sessionStorage.clear();
                    
                    window.location.href = 'login_signup.html';
                } else {
                    console.error('Logout failed');
                    localStorage.clear();
                    window.location.href = 'login_signup.html';
                }
            } catch (error) {
                console.error('Logout error:', error);
                localStorage.clear();
                window.location.href = 'login_signup.html';
            }
        });
    }

    // --- Dashboard Data Loading Functions ---
    async function loadDashboardData() {
        try {
            // Load both dashboard stats and analytics data
            const [dashboardResponse, analyticsResponse] = await Promise.all([
                fetch('/events/dashboard-stats', { credentials: 'include' }),
                fetch('/events/analytics-data', { credentials: 'include' })
            ]);
            
            if (dashboardResponse.ok) {
                const stats = await dashboardResponse.json();
                updateDashboardStats(stats);
            }
            
            if (analyticsResponse.ok) {
                const analyticsData = await analyticsResponse.json();
                // Update dashboard stats with analytics data
                updateDashboardStats(analyticsData);
                // Update charts with real data
                updateChartsWithRealData(analyticsData);
            }
            
            if (!dashboardResponse.ok && !analyticsResponse.ok) {
                console.error('Failed to load dashboard data');
                loadFallbackData();
            }
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            loadFallbackData();
        }
    }

    function updateDashboardStats(stats) {
        // Update Total Events
        const totalEventsEl = document.getElementById('total-events-count');
        if (totalEventsEl) totalEventsEl.textContent = stats.totalEvents || 0;

        // Update Active Events
        const activeEventsEl = document.getElementById('active-events-count');
        if (activeEventsEl) activeEventsEl.textContent = stats.activeEvents || 0;

        // Update Monthly Events
        const monthlyEventsEl = document.getElementById('monthly-events');
        if (monthlyEventsEl) monthlyEventsEl.textContent = stats.monthlyEvents || 0;

        // Update Page Views
        const totalViewsEl = document.getElementById('total-views');
        if (totalViewsEl) totalViewsEl.textContent = stats.totalViews || 0;

        // Update Registration Clicks
        const totalClicksEl = document.getElementById('total-clicks');
        if (totalClicksEl) totalClicksEl.textContent = stats.totalClicks || 0;
    }

    async function loadMyEvents() {
        try {
            const response = await fetch('/events/my-events', {
                credentials: 'include'
            });
            
            if (response.ok) {
                const eventGroups = await response.json();
                updateEventsDisplay(eventGroups);
                
                // Store all events for search and filter
                allOrganizerEvents = { ...eventGroups };
                filteredOrganizerEvents = { ...eventGroups };
                
                // Initialize search functionality if not already done
                if (!window.organizerEventsSearchInitialized) {
                    initializeOrganizerEventsSearch();
                    window.organizerEventsSearchInitialized = true;
                }
            } else {
                console.error('Failed to load events');
                // Load fallback demo data
                loadFallbackData();
            }
        } catch (error) {
            console.error('Error loading events:', error);
            // Load fallback demo data
            loadFallbackData();
        }
    }

    function updateEventsDisplay(eventGroups) {
        // Update active and past events (no more pending since events are auto-approved)
        updateEventList('active-events', eventGroups.active);
        updateEventList('past-events', eventGroups.past);
    }

    function updateEventList(containerId, events) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (events.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-8">No events found.</p>';
            return;
        }

        const eventsHTML = events.map(event => {
            const eventDate = new Date(event.date);
            const formattedDate = eventDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            
            // Use click tracking instead of registrations
            const clickCount = event.clickTracking?.registrationClicks || 0;
            const sponsorInquiries = event.sponsorInquiries ? event.sponsorInquiries.length : 0;
            const questions = event.questions ? event.questions.length : 0;
            
            return `
                <div class="bg-gray-50 p-6 rounded-lg border">
                    <div class="flex justify-between items-start">
                        <div class="flex-1">
                            <h3 class="text-lg font-semibold text-gray-800">${event.title}</h3>
                            <p class="text-gray-600 mt-1">${formattedDate} â€¢ ${event.location}</p>
                            <div class="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                                <span><i class="fas fa-mouse-pointer mr-1"></i>${clickCount} registration clicks</span>
                                ${sponsorInquiries > 0 ? `<span><i class="fas fa-handshake mr-1"></i>${sponsorInquiries} sponsor inquiries</span>` : ''}
                                ${questions > 0 ? `<span><i class="fas fa-question-circle mr-1"></i>${questions} questions</span>` : ''}
                                <span class="px-2 py-1 rounded text-xs ${getStatusBadgeClass(event.status)}">${event.status}</span>
                            </div>
                        </div>
                        <div class="flex space-x-2 ml-4">
                            <button onclick="editEvent('${event._id}')" class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm">
                                <i class="fas fa-edit mr-1"></i>Edit
                            </button>
                            <button onclick="requestDeleteEvent('${event._id}')" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm">
                                <i class="fas fa-trash mr-1"></i>Delete
                            </button>
                            <a href="event_page.html?id=${event._id}" class="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm inline-block">
                                <i class="fas fa-eye mr-1"></i>View
                            </a>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = eventsHTML;
    }

    function getStatusBadgeClass(status) {
        switch(status) {
            case 'active': return 'bg-green-100 text-green-800';
            case 'suspended': return 'bg-yellow-100 text-yellow-800';
            case 'removed': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    }

    // Make requestDeleteEvent function global
    window.requestDeleteEvent = async function(eventId) {
        // Show warning and get deletion reason
        const confirmed = confirm(
            "âš ï¸ WARNING: If your deletion request is approved by an admin, this event will be permanently deleted from the database with no way to recover it.\n\n" +
            "All registrations, comments, and event data will be lost forever.\n\n" +
            "Are you sure you want to proceed with the deletion request?"
        );
        
        if (!confirmed) return;
        
        const reason = prompt(
            "Please provide a reason for deleting this event:\n\n" +
            "(This will help the admin understand why you want to delete the event)"
        );
        
        if (!reason || reason.trim() === '') {
            alert('Deletion reason is required. Request cancelled.');
            return;
        }
        
        try {
            const response = await fetch(`/events/${eventId}/request-deletion`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ reason: reason.trim() })
            });
            
            if (response.ok) {
                const result = await response.json();
                alert('Deletion request submitted successfully! An admin will review your request.');
                loadMyEvents(); // Refresh the events list
            } else {
                const error = await response.json();
                alert(`Failed to submit deletion request: ${error.message || 'Unknown error'}`);
            }
        } catch (error) {
            console.error('Error submitting deletion request:', error);
            alert('An error occurred while submitting the deletion request. Please try again.');
        }
    };

    // Make editEvent function global for onclick handlers
    window.editEvent = function(eventId) {
        // Redirect to the comprehensive event editing page
        window.location.href = `event_edit.html?id=${eventId}`;
    };

    // Make viewRegistrations function global
    window.viewRegistrations = async function(eventId) {
        try {
            const response = await fetch(`/events/${eventId}/registrations`, {
                credentials: 'include'
            });
            
            if (response.ok) {
                const registrations = await response.json();
                displayRegistrationsModal(registrations);
            } else {
                alert('Failed to load registrations');
            }
        } catch (error) {
            console.error('Error loading registrations:', error);
            alert('Error loading registrations');
        }
    };

    function displayRegistrationsModal(registrations) {
        const modalHTML = `
            <div id="registrations-modal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div class="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-96 overflow-y-auto">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-xl font-bold">Event Registrations (${registrations.length})</h3>
                        <button onclick="closeRegistrationsModal()" class="text-gray-500 hover:text-gray-700">
                            <i class="fas fa-times text-xl"></i>
                        </button>
                    </div>
                    
                    ${registrations.length === 0 ? 
                        '<p class="text-gray-500 text-center py-8">No registrations yet.</p>' :
                        `<div class="overflow-x-auto">
                            <table class="min-w-full bg-white">
                                <thead class="bg-gray-50">
                                    <tr>
                                        <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                        <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                                        <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">University</th>
                                        <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Registration Date</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-gray-200">
                                    ${registrations.map(reg => `
                                        <tr>
                                            <td class="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">${reg.name}</td>
                                            <td class="px-4 py-2 whitespace-nowrap text-sm text-gray-500">${reg.email}</td>
                                            <td class="px-4 py-2 whitespace-nowrap text-sm text-gray-500">${reg.university || 'N/A'}</td>
                                            <td class="px-4 py-2 whitespace-nowrap text-sm text-gray-500">${new Date(reg.registrationDate).toLocaleDateString()}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>`
                    }
                    
                    <div class="mt-4 flex justify-end space-x-2">
                        <button onclick="exportRegistrations()" class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded">
                            <i class="fas fa-download mr-1"></i>Export CSV
                        </button>
                        <button onclick="closeRegistrationsModal()" class="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal if present
        const existingModal = document.getElementById('registrations-modal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Store registrations data for export
        window.currentRegistrations = registrations;
    }

    window.closeRegistrationsModal = function() {
        const modal = document.getElementById('registrations-modal');
        if (modal) {
            modal.remove();
        }
    };

    window.exportRegistrations = function() {
        if (!window.currentRegistrations) return;
        
        const csvContent = [
            'Name,Email,Phone,University,Registration Date',
            ...window.currentRegistrations.map(reg => 
                `"${reg.name}","${reg.email}","${reg.phone || ''}","${reg.university || ''}","${new Date(reg.registrationDate).toLocaleDateString()}`
            )
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'event_registrations.csv';
        a.click();
        window.URL.revokeObjectURL(url);
    };

    // --- Sponsor Inquiries Management ---
    async function loadSponsorInquiries(showArchived = false) {
        try {
            const url = showArchived ? '/events/sponsor-inquiries?showArchived=true' : '/events/sponsor-inquiries';
            const response = await fetch(url, {
                credentials: 'include'
            });
            
            if (response.ok) {
                const inquiries = await response.json();
                displaySponsorInquiries(inquiries);
            } else {
                console.error('Failed to load sponsor inquiries');
                // Load fallback demo data
                loadFallbackData();
            }
        } catch (error) {
            console.error('Error loading sponsor inquiries:', error);
            // Load fallback demo data
            loadFallbackData();
        }
    }

    function displaySponsorInquiries(inquiries) {
        const container = document.getElementById('sponsor-inquiries-list');
        if (!container) return;

        if (inquiries.length === 0) {
            container.innerHTML = '<div class="text-center py-8 text-gray-500">No sponsor inquiries yet.</div>';
            return;
        }

        const inquiriesHTML = inquiries.map(inquiry => {
            const submittedDate = new Date(inquiry.submittedAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            const isArchived = inquiry.status === 'archived';
            const isResolved = inquiry.status === 'approved' || inquiry.status === 'rejected';

            return `
                <div class="bg-white border rounded-lg p-6 shadow-sm ${isArchived ? 'opacity-60 border-gray-300' : ''}">
                    <div class="flex justify-between items-start mb-4">
                        <div>
                            <h3 class="text-lg font-semibold text-gray-800">${inquiry.company}</h3>
                            <p class="text-sm text-gray-600">For: ${inquiry.eventTitle}</p>
                            <p class="text-sm text-gray-500">Submitted: ${submittedDate}</p>
                        </div>
                        <span class="px-3 py-1 rounded-full text-sm ${getInquiryStatusClass(inquiry.status)}">${inquiry.status}</span>
                    </div>
                    <div class="mb-4">
                        <p class="text-sm text-gray-600 mb-2"><strong>Contact:</strong> ${inquiry.contact}</p>
                        <p class="text-sm text-gray-600 mb-2"><strong>Email:</strong> ${inquiry.email}</p>
                        <p class="text-sm text-gray-700"><strong>Message:</strong></p>
                        <p class="text-sm text-gray-600 mt-1 p-3 bg-gray-50 rounded">${inquiry.message}</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        ${isArchived ? `
                            <button onclick="restoreInquiry('${inquiry._id}')" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">
                                <i class="fas fa-undo mr-1"></i>Restore
                            </button>
                        ` : `
                            <a href="mailto:${inquiry.email}?subject=Re: Sponsorship Inquiry for ${inquiry.eventTitle}" 
                               class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm">
                                <i class="fas fa-envelope mr-1"></i>Reply
                            </a>
                            ${inquiry.status === 'pending' ? `
                                <button onclick="updateInquiryStatus('${inquiry._id}', 'contacted')" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">
                                    <i class="fas fa-phone mr-1"></i>Mark Contacted
                                </button>
                                <button onclick="updateInquiryStatus('${inquiry._id}', 'approved')" class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm">
                                    <i class="fas fa-check mr-1"></i>Approve
                                </button>
                                <button onclick="updateInquiryStatus('${inquiry._id}', 'rejected')" class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm">
                                    <i class="fas fa-times mr-1"></i>Reject
                                </button>
                            ` : inquiry.status === 'contacted' ? `
                                <button onclick="updateInquiryStatus('${inquiry._id}', 'approved')" class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm">
                                    <i class="fas fa-check mr-1"></i>Approve
                                </button>
                                <button onclick="updateInquiryStatus('${inquiry._id}', 'rejected')" class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm">
                                    <i class="fas fa-times mr-1"></i>Reject
                                </button>
                            ` : ''}
                            <button onclick="archiveInquiry('${inquiry._id}')" class="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded text-sm">
                                <i class="fas fa-archive mr-1"></i>Archive
                            </button>
                        `}
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = inquiriesHTML;
        updateBadge('inquiries-badge', inquiries.filter(i => i.status === 'pending').length);
    }

    // --- Questions Management ---
    async function loadQuestions(showArchived = false) {
        try {
            const url = showArchived ? '/events/questions?showArchived=true' : '/events/questions';
            const response = await fetch(url, {
                credentials: 'include'
            });
            
            if (response.ok) {
                const questions = await response.json();
                displayQuestions(questions);
            } else {
                console.error('Failed to load questions');
                // Load fallback demo data
                loadFallbackData();
            }
        } catch (error) {
            console.error('Error loading questions:', error);
            // Load fallback demo data
            loadFallbackData();
        }
    }

    function displayQuestions(questions) {
        const container = document.getElementById('questions-list');
        if (!container) return;

        if (questions.length === 0) {
            container.innerHTML = '<div class="text-center py-8 text-gray-500">No questions yet.</div>';
            return;
        }

        const questionsHTML = questions.map(question => {
            const submittedDate = new Date(question.submittedAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            const isArchived = question.status === 'archived';
            const isAnswered = question.answeredAt;
            const isPublic = question.isPublic;
            const statusBadge = isArchived ?
                '<span class="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">Archived</span>' :
                isAnswered ? 
                '<span class="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Answered</span>' : 
                '<span class="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">Pending</span>';

            // Public visibility toggle for answered questions
            const publicToggle = isAnswered && !isArchived ? `
                <div class="mt-3 p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                    <div>
                        <span class="text-sm font-medium text-gray-700">
                            <i class="fas fa-globe mr-1"></i> Public Q&A
                        </span>
                        <p class="text-xs text-gray-500">Show this Q&A on the event page for all visitors</p>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" class="sr-only peer" ${isPublic ? 'checked' : ''} 
                               onchange="toggleQuestionPublic('${question._id}', this.checked)">
                        <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-gray-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                    </label>
                </div>
            ` : '';

            return `
                <div class="bg-white border rounded-lg p-6 shadow-sm ${isArchived ? 'opacity-60 border-gray-300' : ''}">
                    <div class="flex justify-between items-start mb-4">
                        <div>
                            <h3 class="text-lg font-semibold text-gray-800">${question.name}</h3>
                            <p class="text-sm text-gray-600">For: ${question.eventTitle}</p>
                            <p class="text-sm text-gray-500">Asked: ${submittedDate}</p>
                        </div>
                        <div class="flex items-center gap-2">
                            ${isPublic ? '<span class="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"><i class="fas fa-globe mr-1"></i>Public</span>' : ''}
                            ${statusBadge}
                        </div>
                    </div>
                    <div class="mb-4">
                        <p class="text-sm text-gray-600 mb-2"><strong>Email:</strong> ${question.email}</p>
                        <p class="text-sm text-gray-700"><strong>Question:</strong></p>
                        <p class="text-sm text-gray-600 mt-1 p-3 bg-gray-50 rounded">${question.question}</p>
                        ${question.answer ? `
                            <div class="mt-3">
                                <p class="text-sm text-gray-700 flex items-center gap-2">
                                    <strong>Your Answer:</strong>
                                    ${question.editHistory && question.editHistory.length > 0 ? 
                                        `<span class="text-xs text-gray-400" title="Edited ${question.editHistory.length} time(s)"><i class="fas fa-edit"></i> edited</span>` : ''}
                                </p>
                                <p class="text-sm text-green-700 mt-1 p-3 bg-green-50 rounded">${question.answer}</p>
                            </div>
                        ` : ''}
                    </div>
                    ${publicToggle}
                    ${isArchived ? `
                        <div class="flex flex-wrap gap-2 mt-4">
                            <button onclick="restoreQuestion('${question._id}')" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">
                                <i class="fas fa-undo mr-1"></i>Restore
                            </button>
                        </div>
                    ` : `
                        ${!isAnswered ? `
                            <div class="mb-4">
                                <label class="block text-sm font-medium text-gray-700 mb-2">Write your answer (will be emailed to the user):</label>
                                <textarea id="answer-${question._id}" rows="3" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" placeholder="Type your response here..."></textarea>
                            </div>
                        ` : ''}
                        <div class="flex flex-wrap gap-2 mt-4">
                            <a href="mailto:${question.email}?subject=Re: Question about ${question.eventTitle}" 
                               class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm">
                                <i class="fas fa-envelope mr-1"></i>Email Directly
                            </a>
                            ${!isAnswered ? `
                                <button onclick="submitQuestionAnswer('${question._id}')" class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm">
                                    <i class="fas fa-paper-plane mr-1"></i>Send Answer & Notify
                                </button>
                                <button onclick="markQuestionAnswered('${question._id}')" class="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded text-sm">
                                    <i class="fas fa-check mr-1"></i>Mark Answered (No Email)
                                </button>
                            ` : `
                                <button onclick="markQuestionUnanswered('${question._id}')" class="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded text-sm">
                                    <i class="fas fa-undo mr-1"></i>Mark Unanswered
                                </button>
                            `}
                            <button onclick="archiveQuestion('${question._id}')" class="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded text-sm">
                                <i class="fas fa-archive mr-1"></i>Archive
                            </button>
                        </div>
                    `}
                </div>
            `;
        }).join('');

        container.innerHTML = questionsHTML;
        updateBadge('questions-badge', questions.filter(q => !q.answeredAt).length);
    }

    function getInquiryStatusClass(status) {
        switch(status) {
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'contacted': return 'bg-blue-100 text-blue-800';
            case 'approved': return 'bg-green-100 text-green-800';
            case 'rejected': return 'bg-red-100 text-red-800';
            case 'archived': return 'bg-gray-100 text-gray-600';
            default: return 'bg-gray-100 text-gray-800';
        }
    }

    // --- Toggle event listeners for Show Archived ---
    const showArchivedInquiriesToggle = document.getElementById('showArchivedInquiries');
    if (showArchivedInquiriesToggle) {
        showArchivedInquiriesToggle.addEventListener('change', function() {
            loadSponsorInquiries(this.checked);
        });
    }

    const showArchivedQuestionsToggle = document.getElementById('showArchivedQuestions');
    if (showArchivedQuestionsToggle) {
        showArchivedQuestionsToggle.addEventListener('change', function() {
            loadQuestions(this.checked);
        });
    }

    // --- Restore functions ---
    window.restoreInquiry = async function(inquiryId) {
        try {
            const response = await fetch(`/events/sponsor-inquiries/${inquiryId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ status: 'pending' })
            });
            
            if (response.ok) {
                alert('Sponsor inquiry restored.');
                const showArchived = document.getElementById('showArchivedInquiries')?.checked || false;
                loadSponsorInquiries(showArchived);
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to restore inquiry.');
            }
        } catch (error) {
            console.error('Error restoring inquiry:', error);
            alert('An error occurred while restoring the inquiry.');
        }
    };

    window.restoreQuestion = async function(questionId) {
        try {
            const response = await fetch(`/events/questions/${questionId}/unanswered`, {
                method: 'PUT',
                credentials: 'include'
            });
            
            if (response.ok) {
                alert('Question restored.');
                const showArchived = document.getElementById('showArchivedQuestions')?.checked || false;
                loadQuestions(showArchived);
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to restore question.');
            }
        } catch (error) {
            console.error('Error restoring question:', error);
            alert('An error occurred while restoring the question.');
        }
    };
    
    window.viewEvent = function(eventId) {
        window.open(`/event_page.html?id=${eventId}`, '_blank');
    };
    
    // ==================== EVENT DELETION ====================
    
    window.requestEventDeletion = async function(eventId) {
        // Show warning and get deletion reason
        const confirmed = confirm(
            "âš ï¸ WARNING: If your deletion request is approved by an admin, this event will be permanently deleted from the database with no way to recover it.\n\n" +
            "All registrations, comments, and event data will be lost forever.\n\n" +
            "Are you sure you want to proceed with the deletion request?"
        );
        
        if (!confirmed) return;
        
        const reason = prompt(
            "Please provide a reason for deleting this event:\n\n" +
            "(This will help the admin understand why you want to delete the event)"
        );
        
        if (!reason || reason.trim() === '') {
            alert('Deletion reason is required. Request cancelled.');
            return;
        }
        
        try {
            const response = await fetch(`/events/${eventId}/request-deletion`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ reason: reason.trim() })
            });
            
            if (response.ok) {
                const result = await response.json();
                alert('Deletion request submitted successfully! An admin will review your request.');
                loadMyEvents(); // Refresh the events list
            } else {
                const error = await response.json();
                alert(`Failed to submit deletion request: ${error.message || 'Unknown error'}`);
            }
        } catch (error) {
            console.error('Error submitting deletion request:', error);
            alert('An error occurred while submitting the deletion request. Please try again.');
        }
    };

    // Helper function to update notification badges
    function updateBadge(badgeId, count) {
        const badge = document.getElementById(badgeId);
        if (badge) {
            if (count > 0) {
                badge.textContent = count;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        }
    }
    
    // --- Question and Inquiry Management Functions ---
    
    // Submit answer with email notification
    window.submitQuestionAnswer = async function(questionId) {
        const answerTextarea = document.getElementById(`answer-${questionId}`);
        const answer = answerTextarea ? answerTextarea.value.trim() : '';
        
        if (!answer) {
            alert('Please write an answer before sending.');
            return;
        }
        
        try {
            const response = await fetch(`/events/questions/${questionId}/answered`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ answer })
            });
            
            if (response.ok) {
                alert('Answer sent! The user will receive an email notification.');
                loadQuestions();
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to send answer.');
            }
        } catch (error) {
            console.error('Error sending answer:', error);
            alert('An error occurred while sending the answer.');
        }
    };

    // Make question management functions global
    window.markQuestionAnswered = async function(questionId) {
        try {
            const response = await fetch(`/events/questions/${questionId}/answered`, {
                method: 'PUT',
                credentials: 'include'
            });
            
            if (response.ok) {
                alert('Question marked as answered.');
                loadQuestions(); // Refresh the questions list
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to update question status.');
            }
        } catch (error) {
            console.error('Error updating question status:', error);
            alert('An error occurred while updating question status.');
        }
    };

    window.markQuestionUnanswered = async function(questionId) {
        try {
            const response = await fetch(`/events/questions/${questionId}/unanswered`, {
                method: 'PUT',
                credentials: 'include'
            });
            
            if (response.ok) {
                alert('Question marked as unanswered.');
                loadQuestions(); // Refresh the questions list
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to update question status.');
            }
        } catch (error) {
            console.error('Error updating question status:', error);
            alert('An error occurred while updating question status.');
        }
    };

    window.archiveQuestion = async function(questionId) {
        if (!confirm('Are you sure you want to archive this question?')) {
            return;
        }
        
        try {
            const response = await fetch(`/events/questions/${questionId}/archive`, {
                method: 'PUT',
                credentials: 'include'
            });
            
            if (response.ok) {
                alert('Question archived.');
                const showArchived = document.getElementById('showArchivedQuestions')?.checked || false;
                loadQuestions(showArchived);
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to archive question.');
            }
        } catch (error) {
            console.error('Error archiving question:', error);
            alert('An error occurred while archiving question.');
        }
    };

    window.toggleQuestionPublic = async function(questionId, isPublic) {
        try {
            const response = await fetch(`/events/questions/${questionId}/toggle-public`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ isPublic })
            });
            
            if (response.ok) {
                const data = await response.json();
                // Show a subtle notification instead of alert
                const message = isPublic 
                    ? 'This Q&A is now visible on the event page.' 
                    : 'This Q&A is now private.';
                showToast(message, isPublic ? 'success' : 'info');
            } else {
                const error = await response.json();
                showToast(error.message || 'Failed to update visibility.', 'error');
                // Revert the checkbox state
                const showArchived = document.getElementById('showArchivedQuestions')?.checked || false;
                loadQuestions(showArchived);
            }
        } catch (error) {
            console.error('Error toggling question visibility:', error);
            showToast('An error occurred while updating visibility.', 'error');
            // Revert the checkbox state
            const showArchived = document.getElementById('showArchivedQuestions')?.checked || false;
            loadQuestions(showArchived);
        }
    };

    // Simple toast notification function
    function showToast(message, type = 'info') {
        // Remove any existing toast
        const existingToast = document.querySelector('.toast-notification');
        if (existingToast) existingToast.remove();

        const toast = document.createElement('div');
        toast.className = 'toast-notification fixed bottom-4 right-4 px-6 py-3 rounded-lg shadow-lg z-50 transition-all transform translate-y-0';
        
        const colors = {
            success: 'bg-green-600 text-white',
            error: 'bg-red-600 text-white',
            info: 'bg-gray-700 text-white'
        };
        toast.className += ` ${colors[type] || colors.info}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        // Auto-remove after 3 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // Sponsor inquiry management functions
    window.updateInquiryStatus = async function(inquiryId, status) {
        try {
            const response = await fetch(`/events/sponsor-inquiries/${inquiryId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ status })
            });
            
            if (response.ok) {
                alert(`Sponsor inquiry marked as ${status}.`);
                const showArchived = document.getElementById('showArchivedInquiries')?.checked || false;
                loadSponsorInquiries(showArchived);
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to update inquiry status.');
            }
        } catch (error) {
            console.error('Error updating inquiry status:', error);
            alert('An error occurred while updating inquiry status.');
        }
    };

    window.archiveInquiry = async function(inquiryId) {
        if (!confirm('Are you sure you want to archive this sponsor inquiry?')) {
            return;
        }
        
        try {
            const response = await fetch(`/events/sponsor-inquiries/${inquiryId}/archive`, {
                method: 'PUT',
                credentials: 'include'
            });
            
            if (response.ok) {
                alert('Sponsor inquiry archived.');
                const showArchived = document.getElementById('showArchivedInquiries')?.checked || false;
                loadSponsorInquiries(showArchived);
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to archive inquiry.');
            }
        } catch (error) {
            console.error('Error archiving inquiry:', error);
            alert('An error occurred while archiving inquiry.');
        }
    };

    // --- Notices Management ---
    async function loadNotices() {
        try {
            // Load admin notifications for organizers
            const response = await fetch('/users/notifications', {
                credentials: 'include'
            });
            
            if (response.ok) {
                const data = await response.json();
                
                // Normalize priority values for filtering
                const priorityMap = {
                    'info': 'low', 'low': 'low',
                    'success': 'normal', 'normal': 'normal',
                    'warning': 'high', 'high': 'high',
                    'urgent': 'urgent'
                };
                
                window.allOrgNotices = (data.notifications || []).map(n => ({
                    ...n,
                    normalizedPriority: priorityMap[n.priority] || 'low'
                }));
                
                displayNotices(window.allOrgNotices);
                updateBadge('notices-badge', data.unreadCount || 0);
            } else {
                console.error('Failed to load notifications');
                displayNotices([]);
            }
        } catch (error) {
            console.error('Error loading notifications:', error);
            displayNotices([]);
        }
    }

    function displayNotices(notices) {
        const container = document.getElementById('notices-list');
        if (!container) return;
        
        // Apply current filter using normalized priority
        const currentFilter = window.currentOrgNoticeFilter || 'all';
        let filtered = notices;
        if (currentFilter !== 'all') {
            filtered = notices.filter(n => n.normalizedPriority === currentFilter);
        }

        if (notices.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-bell-slash text-6xl text-gray-300 mb-4"></i>
                    <h3 class="text-xl font-medium mb-2">No Notifications</h3>
                    <p>You're all caught up! New notifications will appear here.</p>
                </div>
            `;
            return;
        }
        
        if (filtered.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-filter text-4xl text-gray-300 mb-4"></i>
                    <p>No notifications match this filter.</p>
                </div>
            `;
            return;
        }

        renderOrgNotices(filtered);
    }

    function renderOrgNotices(notices) {
        const container = document.getElementById('notices-list');
        if (!container) return;
        
        if (notices.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-filter text-4xl text-gray-300 mb-4"></i>
                    <p>No notifications match this filter.</p>
                </div>
            `;
            return;
        }

        const priorityConfig = {
            'urgent': { border: 'border-red-500', bg: 'bg-red-50', icon: 'fire', iconColor: 'text-red-600', label: 'Urgent', labelBg: 'bg-red-600' },
            'high': { border: 'border-yellow-500', bg: 'bg-yellow-50', icon: 'exclamation-triangle', iconColor: 'text-yellow-600', label: 'Warning', labelBg: 'bg-yellow-500' },
            'warning': { border: 'border-yellow-500', bg: 'bg-yellow-50', icon: 'exclamation-triangle', iconColor: 'text-yellow-600', label: 'Warning', labelBg: 'bg-yellow-500' },
            'normal': { border: 'border-green-500', bg: 'bg-green-50', icon: 'check-square', iconColor: 'text-green-600', label: 'Good News', labelBg: 'bg-green-500' },
            'success': { border: 'border-green-500', bg: 'bg-green-50', icon: 'check-square', iconColor: 'text-green-600', label: 'Good News', labelBg: 'bg-green-500' },
            'low': { border: 'border-blue-500', bg: 'bg-blue-50', icon: 'info-circle', iconColor: 'text-blue-600', label: 'Information', labelBg: 'bg-blue-500' },
            'info': { border: 'border-blue-500', bg: 'bg-blue-50', icon: 'info-circle', iconColor: 'text-blue-600', label: 'Information', labelBg: 'bg-blue-500' }
        };

        const noticesHTML = notices.map(notice => {
            const isRead = notice.isRead;
            const style = priorityConfig[notice.priority] || priorityConfig['low'];
            const normalizedPriority = notice.normalizedPriority || 'low';
            const timeAgo = formatTimeAgo(new Date(notice.createdAt));

            return `
                <div class="border-l-4 ${style.border} ${style.bg} p-4 rounded-r-lg ${isRead ? 'opacity-60' : ''} cursor-pointer hover:shadow-md transition-shadow"
                     onclick="openNotificationModal('${notice._id}', '${encodeURIComponent(notice.title)}', '${encodeURIComponent(notice.message)}', '${normalizedPriority}', '${notice.createdAt}', ${isRead})"
                     data-priority="${normalizedPriority}">
                    <div class="flex justify-between items-start">
                        <div class="flex items-start flex-1">
                            <i class="fas fa-${style.icon} ${style.iconColor} mt-1 mr-3 text-lg"></i>
                            <div class="flex-1 min-w-0">
                                <div class="flex items-center gap-2 flex-wrap">
                                    <h3 class="font-bold text-lg text-gray-800">${notice.title}</h3>
                                    ${!isRead ? '<span class="w-2 h-2 bg-red-500 rounded-full flex-shrink-0"></span>' : ''}
                                    <span class="px-2 py-0.5 ${style.labelBg} text-white text-xs rounded-full">${style.label}</span>
                                </div>
                                <p class="mt-2 text-gray-700 line-clamp-2">${notice.message}</p>
                            </div>
                        </div>
                        <div class="flex flex-col items-end ml-4 flex-shrink-0">
                            <span class="text-gray-500 text-sm">${timeAgo}</span>
                            ${!isRead ? `
                                <button onclick="event.stopPropagation(); markNoticeRead('${notice._id}')" class="mt-2 text-sm text-purple-600 hover:text-purple-800">
                                    Mark as read
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = noticesHTML;
    }

    function formatTimeAgo(date) {
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
        const diffMinutes = Math.ceil(diffTime / (1000 * 60));

        if (diffMinutes < 60) {
            return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
        } else if (diffHours < 24) {
            return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
        } else if (diffDays < 7) {
            return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    // Filter notifications
    window.currentOrgNoticeFilter = 'all';
    
    window.filterOrgNotices = function(type) {
        // Store current filter
        window.currentOrgNoticeFilter = type;
        
        const filterBtns = document.querySelectorAll('.org-filter-btn');
        filterBtns.forEach(btn => {
            btn.classList.remove('bg-purple-500', 'text-white', 'active');
            btn.classList.add('bg-gray-200', 'text-gray-700');
        });
        
        const activeBtn = document.querySelector(`.org-filter-btn[data-filter="${type}"]`);
        if (activeBtn) {
            activeBtn.classList.remove('bg-gray-200', 'text-gray-700');
            activeBtn.classList.add('bg-purple-500', 'text-white', 'active');
        }

        if (!window.allOrgNotices) return;
        
        let filtered = window.allOrgNotices;
        if (type !== 'all') {
            filtered = window.allOrgNotices.filter(n => n.normalizedPriority === type);
        }
        
        renderOrgNotices(filtered);
    };

    // Mark all as read
    window.markAllOrgNoticesRead = async function() {
        try {
            const response = await fetch('/users/notifications/read-all', {
                method: 'PUT',
                credentials: 'include'
            });
            
            if (response.ok) {
                loadNotices();
            }
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    // Modal functions
    window.currentNotificationId = null;

    window.openNotificationModal = function(id, title, message, priority, createdAt, isRead) {
        window.currentNotificationId = id;
        
        const priorityConfig = {
            'urgent': { icon: 'fire', color: 'text-red-600', bg: 'bg-red-100', label: 'Urgent' },
            'high': { icon: 'exclamation-triangle', color: 'text-yellow-600', bg: 'bg-yellow-100', label: 'Warning' },
            'normal': { icon: 'check-square', color: 'text-green-600', bg: 'bg-green-100', label: 'Good News' },
            'low': { icon: 'info-circle', color: 'text-blue-600', bg: 'bg-blue-100', label: 'Information' }
        };
        
        const config = priorityConfig[priority] || priorityConfig['low'];
        
        document.getElementById('notificationModalTitle').textContent = decodeURIComponent(title);
        document.getElementById('notificationModalMessage').textContent = decodeURIComponent(message);
        document.getElementById('notificationModalPriority').innerHTML = `
            <span class="inline-flex items-center px-3 py-1 rounded-full ${config.bg} ${config.color}">
                <i class="fas fa-${config.icon} mr-2"></i>${config.label}
            </span>
        `;
        document.getElementById('notificationModalTime').innerHTML = `
            <i class="fas fa-clock mr-1"></i>${new Date(createdAt).toLocaleString()}
        `;
        
        const markReadBtn = document.getElementById('notificationModalMarkRead');
        if (markReadBtn) {
            markReadBtn.style.display = isRead ? 'none' : 'block';
        }
        
        document.getElementById('notificationModal').classList.remove('hidden');
    };

    window.closeNotificationModal = function() {
        document.getElementById('notificationModal').classList.add('hidden');
        window.currentNotificationId = null;
    };

    window.markAndCloseNotification = async function() {
        if (window.currentNotificationId) {
            await markNoticeRead(window.currentNotificationId);
            closeNotificationModal();
        }
    };

    // Make notice management function global
    window.markNoticeRead = async function(noticeId) {
        try {
            const response = await fetch(`/users/notifications/${noticeId}/read`, {
                method: 'PUT',
                credentials: 'include'
            });
            
            if (response.ok) {
                loadNotices();
            }
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    // Fallback data for demo purposes when API calls fail
    function loadFallbackData() {
        // Mock dashboard stats
        const mockStats = {
            totalEvents: 2,
            activeEvents: 1,
            totalSponsorInquiries: 2,
            totalQuestions: 4
        };
        displayDashboardStats(mockStats);
        
        // Mock events data (using new status model)
        const mockEvents = {
            active: [
                { _id: '1', title: 'Tech Conference 2025', date: '2025-08-15', category: 'conference', status: 'active', clickTracking: { registrationClicks: 24 } }
            ],
            past: [
                { _id: '2', title: 'Music Festival', date: '2024-09-20', category: 'music', status: 'active', clickTracking: { registrationClicks: 156 } }
            ]
        };
        displayEvents(mockEvents);
    }
    
    // --- Analytics Charts Initialization ---
    function initCharts() {
        initializeCharts();
    }

    // Initialize Analytics Charts
    async function initializeCharts() {
        // Try to load real data first
        try {
            const response = await fetch('/events/analytics-data', {
                credentials: 'include'
            });
            
            if (response.ok) {
                const analyticsData = await response.json();
                // Create charts with real data
                createEventsChart(analyticsData.chartData?.eventsOverTime);
                createAttendeesChart(analyticsData.chartData?.eventsByCategory);
            } else {
                // Create charts with placeholder data
                createEventsChart();
                createAttendeesChart();
            }
        } catch (error) {
            console.error('Error loading analytics data:', error);
            // Create charts with placeholder data
            createEventsChart();
            createAttendeesChart();
        }
    }

    // Store chart instances for updates
    let eventsChart = null;
    let attendeesChart = null;

    // Events Over Time Chart with Real Data
    function createEventsChart(realData = null) {
        const ctx = document.getElementById('eventsChart');
        if (!ctx) return;

        // Use real data if available, otherwise use placeholder
        const labels = realData ? realData.map(item => item.month) : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
        const data = realData ? realData.map(item => item.events) : [0, 0, 0, 0, 0, 0];

        const config = {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Events Created',
                    data: data,
                    borderColor: 'rgba(139, 92, 246, 1)',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: 'rgba(139, 92, 246, 1)',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: 'rgba(139, 92, 246, 1)',
                        borderWidth: 1
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    x: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                }
            }
        };

        eventsChart = new Chart(ctx, config);
    }

    // Attendees by Category Chart with Real Data
    function createAttendeesChart(realData = null) {
        const ctx = document.getElementById('attendeesChart');
        if (!ctx) return;

        // Use real data if available, otherwise use placeholder
        const labels = realData ? realData.map(item => item.category) : ['No Events', 'Created', 'Yet'];
        const data = realData ? realData.map(item => item.count) : [1, 0, 0];
        const colors = [
            '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444',
            '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444'
        ];

        const config = {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors.slice(0, labels.length),
                    borderWidth: 2,
                    borderColor: '#ffffff',
                    hoverBorderWidth: 3,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: 'rgba(139, 92, 246, 1)',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        };

        attendeesChart = new Chart(ctx, config);
    }

    // Update charts with real data from the server
    async function updateChartsWithRealData(stats) {
        try {
            // Fetch detailed analytics data
            const analyticsResponse = await fetch('/events/analytics-data', {
                credentials: 'include'
            });
            
            if (analyticsResponse.ok) {
                const analyticsData = await analyticsResponse.json();
                
                // Update events chart with real monthly data
                if (eventsChart && analyticsData.chartData?.eventsOverTime) {
                    const monthlyData = analyticsData.chartData.eventsOverTime;
                    eventsChart.data.labels = monthlyData.map(item => item.month);
                    eventsChart.data.datasets[0].data = monthlyData.map(item => item.events);
                    eventsChart.update();
                }
                
                // Update category chart with real category data
                if (attendeesChart && analyticsData.chartData?.eventsByCategory) {
                    const categoryData = analyticsData.chartData.eventsByCategory;
                    attendeesChart.data.labels = categoryData.map(item => item.category);
                    attendeesChart.data.datasets[0].data = categoryData.map(item => item.count);
                    attendeesChart.update();
                }
            }
        } catch (error) {
            console.error('Error loading analytics data:', error);
            // Charts will continue showing their current data
        }
    }

    // Load fallback data when server data is unavailable
    function loadFallbackData() {
        const totalEventsEl = document.getElementById('total-events-count');
        if (totalEventsEl) totalEventsEl.textContent = '12';

        const activeEventsEl = document.getElementById('active-events-count');
        if (activeEventsEl) activeEventsEl.textContent = '5';
    }

    // Load and display real recent activity
    async function loadRecentActivity() {
        try {
            const response = await fetch('/events/analytics-data', {
                credentials: 'include'
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.recentActivity) {
                    displayRecentActivity(data.recentActivity);
                }
            }
        } catch (error) {
            console.error('Error loading recent activity:', error);
            // Keep existing hardcoded activity if API fails
        }
    }

    // Display recent activity in the UI
    function displayRecentActivity(activities) {
        const container = document.getElementById('recent-activity');
        if (!container) return;

        // Show empty state if no activities
        if (!activities || activities.length === 0) {
            container.innerHTML = `
                <div class="activity-item flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <div class="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-history text-gray-400 text-sm"></i>
                    </div>
                    <div class="flex-1">
                        <p class="text-sm font-medium text-gray-500">No recent activity</p>
                        <p class="text-xs text-gray-400">Start creating events to see activity here</p>
                    </div>
                </div>
            `;
            return;
        }

        // Generate icon color classes
        const iconColors = {
            'event_created': { bg: 'bg-purple-100', text: 'text-purple-600' },
            'registrations': { bg: 'bg-emerald-100', text: 'text-emerald-600' },
            'status_update': { bg: 'bg-blue-100', text: 'text-blue-600' },
            'event_approved': { bg: 'bg-green-100', text: 'text-green-600' },
            'event_rejected': { bg: 'bg-red-100', text: 'text-red-600' }
        };

        // Generate HTML for activities
        const activityHTML = activities.map(activity => {
            const colors = iconColors[activity.type] || { bg: 'bg-gray-100', text: 'text-gray-600' };
            
            return `
                <div class="activity-item flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <div class="w-8 h-8 ${colors.bg} rounded-full flex items-center justify-center">
                        <i class="${activity.icon || 'fas fa-info'} ${colors.text} text-sm"></i>
                    </div>
                    <div class="flex-1">
                        <p class="text-sm font-medium text-gray-900">${activity.title}</p>
                        <p class="text-xs text-gray-500">${activity.description}</p>
                        ${activity.time ? `<p class="text-xs text-gray-400 mt-1">${activity.time}</p>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = activityHTML;
    }

    // Load recent activity on page load
    loadRecentActivity();

});
