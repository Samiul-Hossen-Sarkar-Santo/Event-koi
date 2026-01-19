/**
 * Shared Components - Navbar and Footer
 * This file provides consistent navigation and footer across all pages
 */

const SharedComponents = {
    // Current user data (populated after auth check)
    currentUser: null,

    // Initialize shared components
    async init() {
        await this.checkAuth();
        this.renderNavbar();
        this.renderFooter();
        this.setupNavbarEvents();
    },

    // Check authentication status
    async checkAuth() {
        try {
            const response = await fetch('/auth/check-session', {
                method: 'GET',
                credentials: 'include'
            });
            if (response.ok) {
                this.currentUser = await response.json();
            } else {
                this.currentUser = null;
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            this.currentUser = null;
        }
        return this.currentUser;
    },

    // Get navbar links based on user role
    getNavLinks() {
        const role = this.currentUser?.role;
        
        // Base links for everyone
        const links = [
            { href: 'index.html', text: 'Home', icon: 'fa-home' },
            { href: 'events.html', text: 'Events', icon: 'fa-calendar-alt' }
        ];

        // Role-specific links
        if (role === 'admin') {
            links.push({ href: 'admin.html', text: 'Admin Panel', icon: 'fa-shield-alt' });
        } else if (role === 'organizer') {
            links.push({ href: 'event_creation.html', text: 'Host Event', icon: 'fa-plus-circle' });
        }

        // About and Help links for everyone
        links.push({ href: 'about.html', text: 'About', icon: 'fa-info-circle' });
        links.push({ href: 'help.html', text: 'Help', icon: 'fa-question-circle' });

        return links;
    },

    // Get role-based colors
    getRoleColors() {
        const role = this.currentUser?.role;
        const colors = {
            admin: {
                bg: 'bg-red-100',
                hoverBg: 'hover:bg-red-200',
                avatar: 'bg-red-600',
                text: 'text-red-800',
                chevron: 'text-red-500',
                accent: 'red'
            },
            organizer: {
                bg: 'bg-purple-100',
                hoverBg: 'hover:bg-purple-200',
                avatar: 'bg-purple-600',
                text: 'text-purple-800',
                chevron: 'text-purple-500',
                accent: 'purple'
            },
            user: {
                bg: 'bg-gray-100',
                hoverBg: 'hover:bg-gray-200',
                avatar: 'bg-gray-800',
                text: 'text-gray-700',
                chevron: 'text-gray-500',
                accent: 'gray'
            }
        };
        return colors[role] || colors.user;
    },

    // Get dashboard URL based on role
    getDashboardUrl() {
        const role = this.currentUser?.role;
        switch (role) {
            case 'admin': return 'admin.html';
            case 'organizer': return 'organizer.html';
            default: return 'user.html';
        }
    },

    // Render the navbar
    renderNavbar() {
        const navbarContainer = document.getElementById('shared-navbar');
        if (!navbarContainer) return;

        const links = this.getNavLinks();
        const linksHTML = links.map(link => 
            `<a href="${link.href}" class="text-gray-600 hover:text-gray-900 font-medium transition-colors">${link.text}</a>`
        ).join('');

        const mobileLinksHTML = links.map(link => 
            `<a href="${link.href}" class="block py-3 px-4 text-gray-700 hover:bg-gray-100 rounded-lg">
                <i class="fas ${link.icon} mr-2 w-5"></i>${link.text}
            </a>`
        ).join('');

        let userSectionHTML = '';
        let mobileUserHTML = '';

        if (this.currentUser && this.currentUser.authenticated) {
            const colors = this.getRoleColors();
            const displayName = this.currentUser.name || this.currentUser.username || 'User';
            const initial = displayName.charAt(0).toUpperCase();
            const dashboardUrl = this.getDashboardUrl();

            userSectionHTML = `
                <div class="relative">
                    <button id="user-menu-button" class="flex items-center space-x-2 focus:outline-none ${colors.bg} ${colors.hoverBg} py-2 px-3 rounded-lg transition-colors">
                        <div class="w-8 h-8 rounded-full ${colors.avatar} flex items-center justify-center text-white font-bold text-sm">
                            <span>${initial}</span>
                        </div>
                        <span class="hidden md:inline ${colors.text} font-medium">${displayName}</span>
                        <i class="fas fa-chevron-down text-sm ${colors.chevron}"></i>
                    </button>
                    <div id="user-menu" class="hidden absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg py-2 z-50 border border-gray-200">
                        <a href="${dashboardUrl}" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg mx-2">
                            <i class="fas fa-tachometer-alt mr-2 w-4"></i>Dashboard
                        </a>
                        <a href="${dashboardUrl}#profile" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg mx-2">
                            <i class="fas fa-user mr-2 w-4"></i>Profile
                        </a>
                        <div class="border-t border-gray-200 my-2"></div>
                        <button id="logout-btn" class="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg mx-2">
                            <i class="fas fa-sign-out-alt mr-2 w-4"></i>Sign out
                        </button>
                    </div>
                </div>
            `;

            mobileUserHTML = `
                <div class="border-t border-gray-200 mt-4 pt-4">
                    <a href="${dashboardUrl}" class="block py-3 px-4 text-gray-700 hover:bg-gray-100 rounded-lg">
                        <i class="fas fa-tachometer-alt mr-2 w-5"></i>Dashboard
                    </a>
                    <a href="${dashboardUrl}#profile" class="block py-3 px-4 text-gray-700 hover:bg-gray-100 rounded-lg">
                        <i class="fas fa-user mr-2 w-5"></i>Profile
                    </a>
                    <button id="mobile-logout-btn" class="block w-full text-left py-3 px-4 text-gray-700 hover:bg-gray-100 rounded-lg">
                        <i class="fas fa-sign-out-alt mr-2 w-5"></i>Sign out
                    </button>
                </div>
            `;
        } else {
            userSectionHTML = `
                <a href="login_signup.html" class="text-gray-700 hover:text-gray-900 font-medium transition-colors">Log In</a>
                <a href="login_signup.html" class="bg-gradient-to-r from-gray-700 to-gray-800 text-white px-6 py-2 rounded-lg hover:from-gray-800 hover:to-gray-900 transition-all duration-200 font-medium">
                    Join Now
                </a>
            `;

            mobileUserHTML = `
                <div class="border-t border-gray-200 mt-4 pt-4">
                    <a href="login_signup.html" class="block py-3 px-4 text-gray-700 hover:bg-gray-100 rounded-lg">
                        <i class="fas fa-sign-in-alt mr-2 w-5"></i>Log In
                    </a>
                    <a href="login_signup.html" class="block py-3 px-4 bg-gray-800 text-white hover:bg-gray-700 rounded-lg mt-2">
                        <i class="fas fa-user-plus mr-2 w-5"></i>Join Now
                    </a>
                </div>
            `;
        }

        navbarContainer.innerHTML = `
            <nav class="bg-white border-b border-gray-200 sticky top-0 z-50">
                <div class="container mx-auto px-4">
                    <div class="flex justify-between items-center h-16">
                        <!-- Logo -->
                        <a href="index.html" class="flex items-center space-x-3">
                            <div class="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center">
                                <i class="fas fa-network-wired text-white text-lg"></i>
                            </div>
                            <span class="text-xl font-bold text-gray-800">Event Koi?!</span>
                        </a>

                        <!-- Desktop Navigation -->
                        <div class="hidden md:flex items-center space-x-8">
                            ${linksHTML}
                        </div>

                        <!-- User Section -->
                        <div class="flex items-center space-x-4">
                            ${userSectionHTML}
                            <!-- Mobile Menu Button -->
                            <button id="mobile-menu-button" class="md:hidden p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                                <i class="fas fa-bars text-xl"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Mobile Menu -->
                <div id="mobile-menu" class="hidden md:hidden bg-white border-t border-gray-200 py-4 px-4">
                    ${mobileLinksHTML}
                    ${mobileUserHTML}
                </div>
            </nav>
        `;
    },

    // Render the footer
    renderFooter() {
        const footerContainer = document.getElementById('shared-footer');
        if (!footerContainer) return;

        const currentYear = new Date().getFullYear();

        footerContainer.innerHTML = `
            <footer class="bg-gray-900 text-gray-300 py-16">
                <div class="container mx-auto px-4">
                    <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
                        <!-- Brand -->
                        <div>
                            <div class="flex items-center space-x-3 mb-6">
                                <div class="w-8 h-8 bg-gray-700 rounded-lg flex items-center justify-center">
                                    <i class="fas fa-network-wired text-white"></i>
                                </div>
                                <h3 class="text-white text-xl font-bold">Event Koi?!</h3>
                            </div>
                            <p class="mb-6 leading-relaxed">Where meaningful connections meet endless opportunities.</p>
                            <div class="flex space-x-4">
                                <a href="#" class="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors" aria-label="LinkedIn">
                                    <i class="fab fa-linkedin-in"></i>
                                </a>
                                <a href="#" class="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors" aria-label="X (Twitter)">
                                    <i class="fab fa-x-twitter"></i>
                                </a>
                                <a href="#" class="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors" aria-label="Instagram">
                                    <i class="fab fa-instagram"></i>
                                </a>
                            </div>
                        </div>

                        <!-- Platform Links -->
                        <div>
                            <h3 class="text-white text-lg font-semibold mb-6">Platform</h3>
                            <ul class="space-y-3">
                                <li><a href="index.html" class="hover:text-white transition-colors">Home</a></li>
                                <li><a href="events.html" class="hover:text-white transition-colors">Discover Events</a></li>
                                <li><a href="event_creation.html" class="hover:text-white transition-colors">Create Event</a></li>
                                <li><a href="about.html" class="hover:text-white transition-colors">About Us</a></li>
                            </ul>
                        </div>

                        <!-- Support Links -->
                        <div>
                            <h3 class="text-white text-lg font-semibold mb-6">Support</h3>
                            <ul class="space-y-3">
                                <li><a href="help.html" class="hover:text-white transition-colors">Help Center</a></li>
                                <li><a href="contact.html" class="hover:text-white transition-colors">Contact Us</a></li>
                                <li><a href="guidelines.html" class="hover:text-white transition-colors">Community Guidelines</a></li>
                                <li><a href="privacy.html" class="hover:text-white transition-colors">Privacy Policy</a></li>
                                <li><a href="terms.html" class="hover:text-white transition-colors">Terms of Service</a></li>
                            </ul>
                        </div>

                        <!-- Contact Info -->
                        <div>
                            <h3 class="text-white text-lg font-semibold mb-6">Connect</h3>
                            <ul class="space-y-3">
                                <li class="flex items-start">
                                    <i class="fas fa-map-marker-alt mt-1 mr-3 text-gray-400"></i>
                                    <span>San Francisco, CA</span>
                                </li>
                                <li class="flex items-center">
                                    <i class="fas fa-envelope mr-3 text-gray-400"></i>
                                    <span>hello@eventkoi.com</span>
                                </li>
                                <li class="flex items-center">
                                    <i class="fas fa-phone-alt mr-3 text-gray-400"></i>
                                    <span>+1 (555) 123-4567</span>
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div class="border-t border-gray-800 mt-12 pt-8 text-center">
                        <p class="text-gray-400">&copy; ${currentYear} Event Koi?!. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        `;
    },

    // Setup navbar event listeners
    setupNavbarEvents() {
        // Mobile menu toggle
        const mobileMenuButton = document.getElementById('mobile-menu-button');
        const mobileMenu = document.getElementById('mobile-menu');
        
        if (mobileMenuButton && mobileMenu) {
            mobileMenuButton.addEventListener('click', () => {
                mobileMenu.classList.toggle('hidden');
                const icon = mobileMenuButton.querySelector('i');
                if (icon) {
                    icon.classList.toggle('fa-bars');
                    icon.classList.toggle('fa-times');
                }
            });
        }

        // User menu toggle
        const userMenuButton = document.getElementById('user-menu-button');
        const userMenu = document.getElementById('user-menu');
        
        if (userMenuButton && userMenu) {
            userMenuButton.addEventListener('click', (e) => {
                e.stopPropagation();
                userMenu.classList.toggle('hidden');
            });

            // Close menu when clicking outside
            document.addEventListener('click', (e) => {
                if (!userMenuButton.contains(e.target) && !userMenu.contains(e.target)) {
                    userMenu.classList.add('hidden');
                }
            });
        }

        // Logout handlers
        const logoutBtn = document.getElementById('logout-btn');
        const mobileLogoutBtn = document.getElementById('mobile-logout-btn');
        
        const handleLogout = async () => {
            try {
                const response = await fetch('/auth/logout', {
                    method: 'POST',
                    credentials: 'include'
                });
                if (response.ok) {
                    window.location.href = 'index.html';
                }
            } catch (error) {
                console.error('Logout failed:', error);
            }
        };

        if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
        if (mobileLogoutBtn) mobileLogoutBtn.addEventListener('click', handleLogout);
    },

    // Utility: Check if user is authenticated
    isAuthenticated() {
        return this.currentUser && this.currentUser.authenticated;
    },

    // Utility: Get current user role
    getRole() {
        return this.currentUser?.role || null;
    }
};

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    SharedComponents.init();
    
    // Dispatch event for other scripts that need to know when components are ready
    window.dispatchEvent(new CustomEvent('sharedComponentsLoaded'));
});

// Export for use in other scripts
window.SharedComponents = SharedComponents;
