// Authentication and User Management System
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.apiBase = '/สต๊อกสินค้า_final/api';
    }

    // User Roles and Permissions
    static ROLES = {
        ADMIN: 'admin',
        SALES: 'sales',
        PURCHASE: 'purchase',
        PRODUCTION: 'production'
    };

    static PERMISSIONS = {
        // Admin - Full access
        [AuthManager.ROLES.ADMIN]: {
            dashboard: true,
            products: { view: true, add: true, edit: true, delete: true },
            inventory: { view: true, stockIn: true, stockOut: true, transfer: true, adjustment: true },
            reports: { view: true, export: true, all: true },
            import: { view: true, import: true, export: true },
            settings: { view: true, edit: true },
            users: { view: true, add: true, edit: true, delete: true },
            production: { view: true, manage: true },
            purchase: { view: true, manage: true }
        },
        // Sales - View products and stock levels
        [AuthManager.ROLES.SALES]: {
            dashboard: { limited: true },
            products: { view: true, add: false, edit: false, delete: false },
            inventory: { view: true, stockIn: false, stockOut: true, transfer: false, adjustment: false },
            reports: { view: true, export: true, limited: ['stock-report', 'value-report'] },
            import: { view: false, import: false, export: true },
            settings: { view: false, edit: false },
            users: { view: false, add: false, edit: false, delete: false },
            production: { view: false, manage: false },
            purchase: { view: false, manage: false }
        },
        // Purchase - Manage purchasing and stock in
        [AuthManager.ROLES.PURCHASE]: {
            dashboard: { limited: true },
            products: { view: true, add: true, edit: true, delete: false },
            inventory: { view: true, stockIn: true, stockOut: false, transfer: false, adjustment: false },
            reports: { view: true, export: true, limited: ['stock-report', 'movement-report', 'value-report'] },
            import: { view: true, import: true, export: true },
            settings: { view: false, edit: false },
            users: { view: false, add: false, edit: false, delete: false },
            production: { view: false, manage: false },
            purchase: { view: true, manage: true }
        },
        // Production - Manage production and materials
        [AuthManager.ROLES.PRODUCTION]: {
            dashboard: { limited: true },
            products: { view: true, add: false, edit: false, delete: false },
            inventory: { view: true, stockIn: false, stockOut: true, transfer: true, adjustment: true },
            reports: { view: true, export: true, limited: ['stock-report', 'movement-report'] },
            import: { view: false, import: false, export: true },
            settings: { view: false, edit: false },
            users: { view: false, add: false, edit: false, delete: false },
            production: { view: true, manage: true },
            purchase: { view: false, manage: false }
        }
    };

    // API Helper Methods
    async apiCall(endpoint, options = {}) {
        try {
            const response = await fetch(`${this.apiBase}/${endpoint}`, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'API request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Login method using PHP API
    async login(username, password) {
        try {
            const response = await this.apiCall('auth.php?action=login', {
                method: 'POST',
                body: JSON.stringify({ username, password })
            });

            if (response.success) {
                this.currentUser = response.user;
                // Store user info in session storage for persistence
                sessionStorage.setItem('currentUser', JSON.stringify(response.user));
                return { success: true, user: response.user };
            } else {
                return { success: false, message: response.message };
        }
        } catch (error) {
            return { success: false, message: error.message };
    }
    }

    // Logout method using PHP API
    async logout() {
        try {
            await this.apiCall('auth.php?action=logout', { method: 'POST' });
            this.currentUser = null;
            sessionStorage.removeItem('currentUser');
            return { success: true };
        } catch (error) {
            console.error('Logout error:', error);
            // Even if API fails, clear local data
        this.currentUser = null;
            sessionStorage.removeItem('currentUser');
            return { success: true };
        }
    }

    // Check if user is logged in
    async isLoggedIn() {
            try {
            // First check session storage
            const savedUser = sessionStorage.getItem('currentUser');
            if (savedUser) {
                this.currentUser = JSON.parse(savedUser);
            }

            // Verify with server
            const response = await this.apiCall('auth.php?action=check');
                    
            if (response.authenticated) {
                this.currentUser = response.user;
                sessionStorage.setItem('currentUser', JSON.stringify(response.user));
                        return true;
                    } else {
                this.currentUser = null;
                sessionStorage.removeItem('currentUser');
                return false;
                }
            } catch (error) {
            console.error('Auth check error:', error);
            // Fallback to session storage
            const savedUser = sessionStorage.getItem('currentUser');
            if (savedUser) {
                this.currentUser = JSON.parse(savedUser);
                return true;
        }
        return false;
    }
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }

    // Check permissions
    hasPermission(permission, action = null) {
        if (!this.currentUser) return false;

        const userPermissions = AuthManager.PERMISSIONS[this.currentUser.role];
        if (!userPermissions) return false;

        if (action) {
            return userPermissions[permission] && userPermissions[permission][action];
        }

        return userPermissions[permission];
    }

    // Check if user can view a page
    canViewPage(page) {
        if (!this.currentUser) return false;

        const userPermissions = AuthManager.PERMISSIONS[this.currentUser.role];
        if (!userPermissions) return false;

        switch (page) {
            case 'dashboard':
                return userPermissions.dashboard;
            case 'products':
                return userPermissions.products && userPermissions.products.view;
            case 'inventory':
                return userPermissions.inventory && userPermissions.inventory.view;
            case 'reports':
                return userPermissions.reports && userPermissions.reports.view;
            case 'import':
                return userPermissions.import && userPermissions.import.view;
            case 'settings':
                return userPermissions.settings && userPermissions.settings.view;
            case 'users':
                return userPermissions.users && userPermissions.users.view;
            case 'production':
                return userPermissions.production && userPermissions.production.view;
            case 'purchase':
                return userPermissions.purchase && userPermissions.purchase.view;
            default:
                return false;
        }
    }

    // Update user profile
    async updateOwnProfile(userData) {
        try {
            const response = await this.apiCall('auth.php?action=update_profile', {
                method: 'POST',
                body: JSON.stringify(userData)
            });

            if (response.success) {
                this.currentUser = response.user;
                sessionStorage.setItem('currentUser', JSON.stringify(response.user));
                return { success: true, user: response.user };
            } else {
                return { success: false, message: response.message };
    }
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    // Change password
    async changePassword(currentPassword, newPassword) {
        try {
            const response = await this.apiCall('auth.php?action=change_password', {
                method: 'POST',
                body: JSON.stringify({
                    current_password: currentPassword,
                    new_password: newPassword
                })
            });

            return response;
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    // Get user profile
    async getProfile() {
        try {
            const response = await this.apiCall('auth.php?action=profile');
            return response;
        } catch (error) {
            return { success: false, message: error.message };
        }
    }
}

// Global auth manager instance
let authManager;

// Initialize auth manager
function initializeAuth() {
    authManager = new AuthManager();
    return authManager;
}

// Perform logout
async function performLogout() {
    if (!authManager) {
        authManager = new AuthManager();
    }
    
    try {
        await authManager.logout();
        showNotification('ออกจากระบบสำเร็จ', 'success');
        
        // Redirect to login page
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    } catch (error) {
        console.error('Logout error:', error);
        showNotification('เกิดข้อผิดพลาดในการออกจากระบบ', 'error');
    }
}

// Initialize app with user
async function initializeAppWithUser() {
    if (!authManager) {
        authManager = new AuthManager();
    }
    
    try {
        const isLoggedIn = await authManager.isLoggedIn();
        
        if (!isLoggedIn) {
            console.log('User not logged in, redirecting to login');
            window.location.href = 'index.html';
            return;
        }
        
    const user = authManager.getCurrentUser();
        console.log('User logged in:', user);
    
    // Update UI for user
    updateUIForUser(user);
    
        // Load appropriate dashboard
    loadDashboardForUser(user);
    
    } catch (error) {
        console.error('Error initializing app:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูลผู้ใช้', 'error');
    }
    }
    
// Update UI for user
function updateUIForUser(user) {
    // Update user info in header
    const userInfoElements = document.querySelectorAll('.user-info');
    userInfoElements.forEach(element => {
        if (element.querySelector('.user-name')) {
            element.querySelector('.user-name').textContent = user.name;
        }
        if (element.querySelector('.user-role')) {
            element.querySelector('.user-role').textContent = getRoleDisplayName(user.role);
        }
    });

    // Update sidebar based on user permissions
    updateSidebarForUser(user);
}

// Update sidebar for user
function updateSidebarForUser(user) {
    const sidebarItems = document.querySelectorAll('.sidebar-item');
    
    sidebarItems.forEach(item => {
        const page = item.getAttribute('data-page');
        if (page && !authManager.canViewPage(page)) {
            item.style.display = 'none';
        } else {
            item.style.display = 'block';
        }
    });
}

// Load dashboard for user
function loadDashboardForUser(user) {
    switch (user.role) {
        case AuthManager.ROLES.ADMIN:
            loadAdminDashboard();
            break;
        case AuthManager.ROLES.SALES:
            loadSalesDashboard();
            break;
        case AuthManager.ROLES.PURCHASE:
            loadPurchaseDashboard();
            break;
        case AuthManager.ROLES.PRODUCTION:
            loadProductionDashboard();
            break;
        default:
            loadAdminDashboard();
    }
}

// Get role display name
function getRoleDisplayName(role) {
    const roleNames = {
        [AuthManager.ROLES.ADMIN]: 'ผู้ดูแลระบบ',
        [AuthManager.ROLES.SALES]: 'ฝ่ายขาย',
        [AuthManager.ROLES.PURCHASE]: 'ฝ่ายจัดซื้อ',
        [AuthManager.ROLES.PRODUCTION]: 'ฝ่ายผลิต'
    };
    return roleNames[role] || role;
}

// Load different dashboards
function loadAdminDashboard() {
    // Admin sees everything
    console.log('Loading admin dashboard');
}

function loadSalesDashboard() {
    // Sales sees limited data
    console.log('Loading sales dashboard');
}

function loadPurchaseDashboard() {
    // Purchase sees purchasing data
    console.log('Loading purchase dashboard');
}

function loadProductionDashboard() {
    // Production sees production data
    console.log('Loading production dashboard');
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-message">${message}</span>
            <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Close modal
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// Handle login key press
function handleLoginKeyPress(event) {
    if (event.key === 'Enter') {
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.dispatchEvent(new Event('submit'));
        }
    }
} 