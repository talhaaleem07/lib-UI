// Configuration file for API endpoints and app settings

const CONFIG = {
    API_URL: 'http://localhost:3000',

    // Storage keys
    STORAGE_KEYS: {
        AUTH_TOKEN: 'authToken',
        CURRENT_USER: 'currentUser'
    },

    // API Endpoints
    ENDPOINTS: {
        // Auth
        REGISTER: '/register',
        LOGIN: '/login',
        DELETE_USER: '/delete',

        // Books
        BOOKS: '/books',
        SEARCH: '/search',

        // Users
        USERS: '/users',
        USERS_ME: '/users/me',

        // Avatar
        // UPLOAD_AVATAR: '/image',
        AVATAR: '/image',

        // Share
        SHARE: '/share',
        SHARED_BOOKS: (userId) => `/users/${userId}/shared-books`,
        RECEIVED_BOOKS: (userId) => `/users/${userId}/received-books`,
        DELETE_SHARE: (shareId) => `/share/${shareId}`
    },

    // App Settings
    SETTINGS: {
        TOAST_DURATION: 3000,
        MAX_RATING: 5,
        MIN_RATING: 1,
        MIN_YEAR: 1000,
        MAX_YEAR: 2025,
        MIN_PASSWORD_LENGTH: 6
    }
};

// Make config globally accessible
window.CONFIG = CONFIG;