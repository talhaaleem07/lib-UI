// Utility functions for the application

const utils = {
    // Show loading spinner
    showLoading() {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) {
            spinner.classList.add('show');
        }
    },

    // Hide loading spinner
    hideLoading() {
        const spinner = document.getElementById('loadingSpinner');
        if (spinner) {
            spinner.classList.remove('show');
        }
    },

    // Show alert notification
    showAlert(message, type = 'info') {
        // Use modals instead of toast alerts
        if (type === 'success') {
            this.showSuccessModal('Success!', message);
        } else if (type === 'danger' || type === 'error') {
            this.showErrorModal('Error', message);
        } else if (type === 'warning') {
            this.showErrorModal('Warning', message);
        } else {
            this.showSuccessModal('Info', message);
        }
    },

    // Show confirmation modal
    showConfirmModal(title, message, onConfirm) {
        const modal = new bootstrap.Modal(document.getElementById('confirmModal'));
        document.getElementById('confirmModalTitle').textContent = title;
        document.getElementById('confirmModalMessage').textContent = message;
        
        const confirmBtn = document.getElementById('confirmModalAction');
        
        // Remove old event listeners by cloning
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
        
        // Add new event listener
        newConfirmBtn.addEventListener('click', () => {
            modal.hide();
            if (onConfirm) onConfirm();
        });
        
        modal.show();
    },

    // Show success modal
    showSuccessModal(title, message) {
        const modal = new bootstrap.Modal(document.getElementById('successModal'));
        document.getElementById('successModalTitle').textContent = title;
        document.getElementById('successModalMessage').textContent = message;
        modal.show();
    },

    // Show error modal
    showErrorModal(title, message) {
        const modal = new bootstrap.Modal(document.getElementById('errorModal'));
        document.getElementById('errorModalTitle').textContent = title;
        document.getElementById('errorModalMessage').textContent = message;
        modal.show();
    },

    // Generate star rating HTML
    generateStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalf = rating % 1 >= 0.5;
        let stars = '';
        
        for (let i = 0; i < fullStars; i++) {
            stars += '<i class="bi bi-star-fill"></i>';
        }
        if (hasHalf) {
            stars += '<i class="bi bi-star-half"></i>';
        }
        const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);
        for (let i = 0; i < emptyStars; i++) {
            stars += '<i class="bi bi-star"></i>';
        }
        
        return stars + ` <small class="text-muted">(${rating})</small>`;
    },

    // Format date
    formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    },

    // Truncate text
    truncateText(text, maxLength = 80) {
        if (!text) return '';
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    },

    // Get auth token
    getAuthToken() {
        return localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
    },

    // Get current user
    getCurrentUser() {
        const userJson = localStorage.getItem(CONFIG.STORAGE_KEYS.CURRENT_USER);
        return userJson ? JSON.parse(userJson) : null;
    },

    // Save auth token
    saveAuthToken(token) {
        localStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN, token);
    },

    // Save current user
    saveCurrentUser(user) {
        localStorage.setItem(CONFIG.STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    },

    // Clear auth data
    clearAuthData() {
        localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
        localStorage.removeItem(CONFIG.STORAGE_KEYS.CURRENT_USER);
    },

    // Make API request
    async apiRequest(endpoint, options = {}) {
        const token = this.getAuthToken();
        const currentUser = this.getCurrentUser();
        
        const defaultHeaders = {
            'Content-Type': 'application/json',
        };

        if (token) {
            defaultHeaders['Authorization'] = `Bearer ${token}`;
        }

        if (currentUser && currentUser._id) {
            defaultHeaders['user-id'] = currentUser._id;
        }

        const config = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers,
            },
        };

        try {
            console.log('API Request:', `${CONFIG.API_URL}${endpoint}`, config);
            
            const response = await fetch(`${CONFIG.API_URL}${endpoint}`, config);
            
            let data;
            try {
                data = await response.json();
            } catch (jsonError) {
                console.error('JSON Parse Error:', jsonError);
                data = { message: 'Invalid response from server' };
            }
            
            console.log('API Response:', response.status, data);
            
            return {
                ok: response.ok,
                status: response.status,
                data: data
            };
        } catch (error) {
            console.error('API Request Error:', error);
            console.error('Endpoint:', endpoint);
            console.error('Config:', config);
            throw error;
        }
    },

    // Show/Hide sections
    showSection(sectionId) {
        // Hide all sections
        const sections = ['authSection', 'dashboardSection', 'booksSection', 'receivedSection', 'mySharedSection'];
        sections.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.classList.add('d-none');
            }
        });

        // Show requested section
        const section = document.getElementById(sectionId);
        if (section) {
            section.classList.remove('d-none');
        }
    },

    // Show/Hide nav items
    showNavItems() {
        const navItems = ['navDashboard', 'navBooks', 'navShared', 'navMyShared', 'navProfile', 'navLogout'];
        navItems.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.classList.remove('d-none');
            }
        });
    },

    hideNavItems() {
        const navItems = ['navDashboard', 'navBooks', 'navShared', 'navMyShared', 'navProfile', 'navLogout'];
        navItems.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.classList.add('d-none');
            }
        });
    },

    // Validate email
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // Escape HTML to prevent XSS
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// Make utils globally accessible
window.utils = utils;