// Authentication module

const auth = {
    // Show login form
    showLogin() {
        document.getElementById('loginForm').classList.remove('d-none');
        document.getElementById('registerForm').classList.add('d-none');
        document.getElementById('authTitle').textContent = 'Welcome Back';
    },

    // Show register form
    showRegister() {
        document.getElementById('loginForm').classList.add('d-none');
        document.getElementById('registerForm').classList.remove('d-none');
        document.getElementById('authTitle').textContent = 'Create Account';
    },

    // Handle login
    async handleLogin(event) {
        event.preventDefault();
        utils.showLoading();
        
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;

        // Validate email
        if (!utils.isValidEmail(email)) {
            utils.hideLoading();
            utils.showAlert('Please enter a valid email address', 'danger');
            return;
        }

        try {
            const response = await utils.apiRequest(CONFIG.ENDPOINTS.LOGIN, {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });

            if (response.ok) {
                const token = response.data.token;
                
                // Try multiple possible user data structures from backend
                let user = response.data.user || 
                           response.data.data || 
                           { 
                               email, 
                               _id: response.data.userId || response.data.id || response.data._id 
                           };
                
                // Log for debugging
                console.log('Login response:', response.data);
                console.log('Extracted user:', user);
                
                utils.saveAuthToken(token);
                utils.saveCurrentUser(user);
                
                utils.showAlert('Login successful!', 'success');
                
                // Clear form
                document.getElementById('loginEmail').value = '';
                document.getElementById('loginPassword').value = '';
                
                // Navigate to dashboard
                setTimeout(() => {
                    app.showDashboard();
                }, 500);
            } else {
                utils.showAlert(response.data.message || 'Login failed. Please check your credentials.', 'danger');
            }
        } catch (error) {
            console.error('Login error:', error);
            utils.showAlert('Error connecting to server. Please try again.', 'danger');
        } finally {
            utils.hideLoading();
        }
    },

    // Handle register
    async handleRegister(event) {
        event.preventDefault();
        utils.showLoading();
        
        const username = document.getElementById('registerUsername').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = document.getElementById('registerPassword').value;

        // Validate inputs
        if (!username) {
            utils.hideLoading();
            utils.showAlert('Please enter a username', 'danger');
            return;
        }

        if (!utils.isValidEmail(email)) {
            utils.hideLoading();
            utils.showAlert('Please enter a valid email address', 'danger');
            return;
        }

        if (password.length < CONFIG.SETTINGS.MIN_PASSWORD_LENGTH) {
            utils.hideLoading();
            utils.showAlert(`Password must be at least ${CONFIG.SETTINGS.MIN_PASSWORD_LENGTH} characters`, 'danger');
            return;
        }

        try {
            const response = await utils.apiRequest(CONFIG.ENDPOINTS.REGISTER, {
                method: 'POST',
                body: JSON.stringify({ username, email, password })
            });

            if (response.ok) {
                utils.showAlert('Registration successful! Please login.', 'success');
                
                // Clear form
                document.getElementById('registerUsername').value = '';
                document.getElementById('registerEmail').value = '';
                document.getElementById('registerPassword').value = '';
                
                // Switch to login form
                auth.showLogin();
                
                // Pre-fill email in login form
                document.getElementById('loginEmail').value = email;
            } else {
                utils.showAlert(response.data.message || 'Registration failed. Please try again.', 'danger');
            }
        } catch (error) {
            console.error('Registration error:', error);
            utils.showAlert('Error connecting to server. Please try again.', 'danger');
        } finally {
            utils.hideLoading();
        }
    },

    // Logout
    logout() {
        utils.showConfirmModal(
            'Confirm Logout',
            'Are you sure you want to logout?',
            () => {
                // User confirmed logout
                utils.clearAuthData();
                utils.hideNavItems();
                utils.showSection('authSection');
                auth.showLogin();
                utils.showSuccessModal('Logged Out', 'You have been successfully logged out.');
            }
        );
    },

    // Check if user is authenticated
    isAuthenticated() {
        return utils.getAuthToken() !== null;
    },

    // Update user display
    updateUserDisplay() {
        const user = utils.getCurrentUser();
        if (user) {
            const userName = document.getElementById('userName');
            if (userName) {
                userName.textContent = user.username || user.email || 'User';
            }
        }
    }
};

// Make auth globally accessible
window.auth = auth;