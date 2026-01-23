// Main application logic

const app = {
    // Initialize the application
    init() {
        console.log('Book Library App Initialized');

        // Check if user is authenticated
        if (auth.isAuthenticated()) {
            this.showDashboard();
            auth.updateUserDisplay();
        } else {
            utils.showSection('authSection');
            auth.showLogin();
        }

        // Setup modal event listeners
        this.setupModalListeners();
    },

    // Setup modal event listeners
    setupModalListeners() {
        // Reset book form when modal is closed
        const addBookModal = document.getElementById('addBookModal');
        if (addBookModal) {
            addBookModal.addEventListener('hidden.bs.modal', () => {
                document.getElementById('bookForm').reset();
                document.getElementById('bookId').value = '';
                document.getElementById('bookModalTitle').textContent = 'Add New Book';
            });
        }

        // Reset share form when modal is closed
        const shareBookModal = document.getElementById('shareBookModal');
        if (shareBookModal) {
            shareBookModal.addEventListener('hidden.bs.modal', () => {
                document.getElementById('shareForm').reset();
                document.getElementById('shareBookId').value = '';
            });
        }
    },

    // Show dashboard
    async showDashboard() {
        if (!auth.isAuthenticated()) {
            utils.showSection('authSection');
            return;
        }

        utils.showSection('dashboardSection');
        utils.showNavItems();
        auth.updateUserDisplay();

        await books.loadBooks();
        this.updateDashboardStats();
    },

    // Show books section
    async showBooks() {
        if (!auth.isAuthenticated()) {
            utils.showSection('authSection');
            return;
        }

        utils.showSection('booksSection');
        utils.showNavItems();
        auth.updateUserDisplay();

        // Clear search input
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = '';
        }

        await books.loadBooks();
    },

    // Show received books
    async showReceivedBooks() {
        if (!auth.isAuthenticated()) {
            utils.showSection('authSection');
            return;
        }

        utils.showSection('receivedSection');
        utils.showNavItems();
        auth.updateUserDisplay();

        await books.loadReceivedBooks();
    },

    // Show my shared books
    async showMySharedBooks() {
        if (!auth.isAuthenticated()) {
            utils.showSection('authSection');
            return;
        }

        utils.showSection('mySharedSection');
        utils.showNavItems();
        auth.updateUserDisplay();

        await books.loadMySharedBooks();
    },

    async openBooksWithFilter(status) {
        if (!auth.isAuthenticated()) {
            utils.showSection('authSection');
            return;
        }

        // Show books section properly
        utils.showSection('booksSection');
        utils.showNavItems();
        auth.updateUserDisplay();

        // Clear search
        const searchInput = document.getElementById('searchInput');
        if (searchInput) searchInput.value = '';

        // Load books first
        await books.loadBooks();

        // Apply filter
        books.currentStatusFilter = status;
        books.applySearchAndFilter();

        // Activate correct filter button
        document.querySelectorAll('#booksSection button')
            .forEach(btn => {
                if (btn.textContent.toLowerCase() === status) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
    },


    // Show user profile

    async showProfile() {
        if (!auth.isAuthenticated()) {
            utils.showSection('authSection');
            return;
        }

        utils.showSection('profileSection');
        utils.showNavItems();
        auth.updateUserDisplay();

        // Fetch latest user from backend
        try {
            const response = await utils.apiRequest(CONFIG.ENDPOINTS.USERS_ME);
            if (response.ok) {
                const user = response.data.user;
                console.log(user);

                localStorage.setItem(CONFIG.STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));

                document.getElementById('profileUsername').textContent = user.username;
                document.getElementById('profileEmail').textContent = user.email;

                if (user.image) {
                    document.getElementById('profileAvatar').src = user.image;
                }
            } else {
                console.error('Failed to load user:', response.data.message);
            }
        } catch (err) {
            console.error('Error fetching current user:', err);
        }

        this.bindAvatarUpload();
    },

    // Avatar upload handler

    bindAvatarUpload() {
        const form = document.getElementById('avatarForm');

        form.onsubmit = async (e) => {
            e.preventDefault();

            const fileInput = document.getElementById('avatarInput');
            const file = fileInput.files[0];
            if (!file) return;

            const formData = new FormData();
            formData.append('image', file); // must match backend

            try {
                utils.showLoading();

                const response = await fetch(`${CONFIG.API_URL}${CONFIG.ENDPOINTS.AVATAR}`, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${utils.getAuthToken()}`
                    },
                    body: formData
                });

                let data;
                try {
                    data = await response.json();
                } catch {
                    data = { message: 'Invalid response from server' };
                }

                if (!response.ok) {
                    return utils.showErrorModal('Upload Failed', data.message || 'Could not upload avatar');
                }

                // ✅ Fetch latest user from backend
                const userResponse = await utils.apiRequest(CONFIG.ENDPOINTS.USERS_ME);
                if (userResponse.ok) {
                    const user = userResponse.data.user;

                    // Update localStorage
                    localStorage.setItem(CONFIG.STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));

                    // Update profile section
                    document.getElementById('profileUsername').textContent = user.username;
                    document.getElementById('profileEmail').textContent = user.email;
                    document.getElementById('profileAvatar').src = user.image || 'https://via.placeholder.com/120';
                }

                utils.showSuccessModal('Success', 'Avatar uploaded successfully');
                fileInput.value = '';

            } catch (err) {
                console.error(err);
                utils.showErrorModal('Server Error', 'Could not upload avatar');
            } finally {
                utils.hideLoading();
            }
        };
    },


    // Update dashboard statistics
    async updateDashboardStats() {
        const currentUser = utils.getCurrentUser();

        // Book statistics
        const totalBooks = books.allBooks.length;
        const readingBooks = books.allBooks.filter(b => b.status === 'reading').length;
        const completedBooks = books.allBooks.filter(b => b.status === 'completed').length;

        // Update book stat cards
        const totalBooksEl = document.getElementById('totalBooks');
        const readingBooksEl = document.getElementById('readingBooks');
        const completedBooksEl = document.getElementById('completedBooks');

        if (totalBooksEl) totalBooksEl.textContent = totalBooks;
        if (readingBooksEl) readingBooksEl.textContent = readingBooks;
        if (completedBooksEl) completedBooksEl.textContent = completedBooks;

        // Fetch shared books count (books I shared with others)
        if (currentUser && currentUser._id) {
            try {
                const sharedResponse = await utils.apiRequest(CONFIG.ENDPOINTS.SHARED_BOOKS(currentUser._id), {
                    method: 'GET'
                });

                if (sharedResponse.ok) {
                    const sharedData = Array.isArray(sharedResponse.data)
                        ? sharedResponse.data
                        : (sharedResponse.data.sharedBooks || []);

                    const sharedCount = sharedData.length;
                    const sharedBooksCountEl = document.getElementById('sharedBooksCount');
                    if (sharedBooksCountEl) {
                        sharedBooksCountEl.textContent = sharedCount;
                    }
                }
            } catch (error) {
                console.error('Error fetching shared books count:', error);
            }

            // Fetch received books count (books others shared with me)
            try {
                const receivedResponse = await utils.apiRequest(CONFIG.ENDPOINTS.RECEIVED_BOOKS(currentUser._id), {
                    method: 'GET'
                });

                if (receivedResponse.ok) {
                    const receivedData = Array.isArray(receivedResponse.data)
                        ? receivedResponse.data
                        : (receivedResponse.data.receivedBooks || []);

                    const receivedCount = receivedData.length;
                    const receivedBooksCountEl = document.getElementById('receivedBooksCount');
                    if (receivedBooksCountEl) {
                        receivedBooksCountEl.textContent = receivedCount;
                    }
                }
            } catch (error) {
                console.error('Error fetching received books count:', error);
            }
        }
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});

// Make app globally accessible
window.app = app;