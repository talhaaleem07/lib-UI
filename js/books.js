// Books management module

const books = {
    allBooks: [],
    allUsers: [],
    currentStatusFilter: 'all',

    // Load all books
    async loadBooks() {
        utils.showLoading();
        try {
            const response = await utils.apiRequest(CONFIG.ENDPOINTS.BOOKS, {
                method: 'GET'
            });

            if (response.ok) {
                // // Handle both direct array and nested object response
                // this.allBooks = Array.isArray(response.data)
                //     ? response.data
                //     : (response.data.books || []);
                // //this.displayBooks(this.allBooks);
                // this.applySearchAndFilter();

                this.allBooks = Array.isArray(response.data)
                    ? response.data
                    : (response.data.books || []);

                // NEW LINE – mark shared books
                await this.markSharedBooks();

                this.applySearchAndFilter();


            } else {
                utils.showAlert('Failed to load books', 'warning');
                this.allBooks = [];
                this.displayBooks([]);
            }
        } catch (error) {
            console.error('Load books error:', error);
            utils.showAlert('Error loading books', 'danger');
            this.allBooks = [];
            this.displayBooks([]);
        } finally {
            utils.hideLoading();
        }
    },

    // Mark which books are shared
    async markSharedBooks() {
        const currentUser = utils.getCurrentUser();
        if (!currentUser || !currentUser._id) return;

        try {
            const sharedResponse = await utils.apiRequest(
                CONFIG.ENDPOINTS.SHARED_BOOKS(currentUser._id),
                { method: 'GET' }
            );

            if (sharedResponse.ok) {
                const sharedData = Array.isArray(sharedResponse.data)
                    ? sharedResponse.data
                    : (sharedResponse.data.sharedBooks || []);

                this.allBooks.forEach(book => {
                    const isShared = sharedData.some(share => {
                        const sharedBookId =
                            share.book?._id ||
                            share.bookId?._id ||
                            share.bookId;

                        return sharedBookId === book._id;
                    });

                    book.isShared = isShared;
                });
            }

        } catch (error) {
            console.error('Error marking shared books:', error);
        }
    },


    // Display books in grid
    displayBooks(booksArray) {
        const grid = document.getElementById('booksGrid');

        if (!booksArray || booksArray.length === 0) {
            grid.innerHTML = `
            <div class="col-12 empty-state">
                <i class="bi bi-book"></i>
                <h3>No books yet</h3>
                <p>Start building your library by adding your first book!</p>
            </div>
        `;
            return;
        }

        grid.innerHTML = booksArray.map(book => `
        <div class="col-md-6 col-lg-4 col-xl-3">
            <div class="book-card ${book.isShared ? 'border border-info' : ''}">
                <div class="book-card-header">
                    <h5 class="mb-2">${utils.escapeHtml(book.title)}</h5>
                    <p class="mb-1"><small>${utils.escapeHtml(book.author)}</small></p>
                    
                    <div class="d-flex gap-2 align-items-center flex-wrap">
                        <span class="badge ${book.status === 'completed' ? 'bg-success' : 'bg-warning'}">
                            ${book.status}
                        </span>

                        ${book.isShared
                ? '<span class="badge bg-info"><i class="bi bi-people-fill"></i> Shared</span>'
                : ''
            }
                    </div>
                </div>

                <div class="card-body">
                    <div class="mb-2">
                        <span class="genre-badge">${utils.escapeHtml(book.genre)}</span>
                    </div>

                    <div class="mb-2">
                        <small class="text-muted">Published: ${book.publishedYear}</small>
                    </div>

                    <div class="rating-stars mb-3">
                        ${utils.generateStars(book.rating)}
                    </div>

                    ${book.review
                ? `<p class="small text-muted">${utils.escapeHtml(utils.truncateText(book.review, 80))}</p>`
                : ''
            }

                    <div class="d-flex gap-2 mt-3">
                        <button class="btn btn-sm btn-outline-primary flex-fill"
                            onclick="books.editBook('${book._id}')">
                            <i class="bi bi-pencil"></i>
                        </button>

                        <button class="btn btn-sm btn-outline-info flex-fill"
                            onclick="books.openShareModal('${book._id}')">
                            <i class="bi bi-share"></i>
                        </button>

                        <button class="btn btn-sm btn-outline-danger flex-fill"
    onclick="books.deleteBook('${book._id}')">
    <i class="bi bi-trash"></i>
</button>

                    </div>

                    ${book.isShared
                ? '<small class="text-info d-block mt-2"><i class="bi bi-info-circle"></i> Unshare before deleting</small>'
                : ''
            }
                </div>
            </div>
        </div>
    `).join('');
    },


    // Search books

    searchBooks() {
        this.applySearchAndFilter();
    },

    applyStatusFilter(status, btn) {
        this.currentStatusFilter = status;

        // button active UI
        document
            .querySelectorAll('#booksSection .btn')
            .forEach(b => b.classList.remove('active'));

        btn.classList.add('active');

        this.applySearchAndFilter();
    },

    applySearchAndFilter() {
        const query = document.getElementById('searchInput')
            .value.toLowerCase().trim();

        let filteredBooks = [...this.allBooks];

        // status filter
        if (this.currentStatusFilter !== 'all') {
            filteredBooks = filteredBooks.filter(
                book => book.status === this.currentStatusFilter
            );
        }

        // search filter
        if (query) {
            filteredBooks = filteredBooks.filter(book =>
                book.title.toLowerCase().includes(query) ||
                book.author.toLowerCase().includes(query) ||
                book.genre.toLowerCase().includes(query)
            );
        }

        this.displayBooks(filteredBooks);
    },


    // Handle book form submit
    async handleBookSubmit(event) {
        event.preventDefault();
        utils.showLoading();

        const bookId = document.getElementById('bookId').value;
        const bookData = {
            title: document.getElementById('bookTitle').value.trim(),
            author: document.getElementById('bookAuthor').value.trim(),
            genre: document.getElementById('bookGenre').value,
            publishedYear: document.getElementById('bookYear').value,
            rating: document.getElementById('bookRating').value,
            status: document.getElementById('bookStatus').value,
            review: document.getElementById('bookReview').value.trim()
        };

        // Validate inputs
        if (!bookData.title || !bookData.author) {
            utils.hideLoading();
            utils.showAlert('Title and author are required', 'danger');
            return;
        }

        try {
            const url = bookId ? `${CONFIG.ENDPOINTS.BOOKS}/${bookId}` : CONFIG.ENDPOINTS.BOOKS;
            const method = bookId ? 'PATCH' : 'POST';

            const response = await utils.apiRequest(url, {
                method: method,
                body: JSON.stringify(bookData)
            });

            if (response.ok) {
                utils.showAlert(bookId ? 'Book updated successfully!' : 'Book added successfully!', 'success');

                // Close modal
                const modalElement = document.getElementById('addBookModal');
                const modal = bootstrap.Modal.getInstance(modalElement);
                if (modal) {
                    modal.hide();
                }

                // Reset form
                document.getElementById('bookForm').reset();
                document.getElementById('bookId').value = '';

                // Reload books and dashboard
                await this.loadBooks();
                app.updateDashboardStats();
            } else {
                utils.showAlert(response.data.message || 'Failed to save book', 'danger');
            }
        } catch (error) {
            console.error('Save book error:', error);
            utils.showAlert('Error saving book', 'danger');
        } finally {
            utils.hideLoading();
        }
    },

    // Edit book
    editBook(bookId) {
        const book = this.allBooks.find(b => b._id === bookId);
        if (!book) {
            utils.showAlert('Book not found', 'danger');
            return;
        }

        document.getElementById('bookModalTitle').textContent = 'Edit Book';
        document.getElementById('bookId').value = book._id;
        document.getElementById('bookTitle').value = book.title;
        document.getElementById('bookAuthor').value = book.author;
        document.getElementById('bookGenre').value = book.genre;
        document.getElementById('bookYear').value = book.publishedYear;
        document.getElementById('bookRating').value = book.rating;
        document.getElementById('bookStatus').value = book.status;
        document.getElementById('bookReview').value = book.review || '';

        const modal = new bootstrap.Modal(document.getElementById('addBookModal'));
        modal.show();
    },

    // Delete book
    async deleteBook(bookId) {

        const book = this.allBooks.find(b => b._id === bookId);

        // 🔥 If shared → show modal and stop
        if (book && book.isShared) {
            utils.showErrorModal(
                'Cannot Delete Shared Book',
                'Please unshare this book from other users before deleting it.'
            );
            return;
        }

        // If NOT shared → proceed normally
        utils.showConfirmModal(
            'Delete Book',
            'Are you sure you want to delete this book?',
            async () => {
                utils.showLoading();
                try {
                    const response = await utils.apiRequest(
                        `${CONFIG.ENDPOINTS.BOOKS}/${bookId}`,
                        { method: 'DELETE' }
                    );

                    if (response.ok) {
                        utils.showSuccessModal(
                            'Book Deleted',
                            'Book deleted successfully!'
                        );

                        await this.loadBooks();
                        app.updateDashboardStats();

                    } else {
                        utils.showErrorModal(
                            'Delete Failed',
                            response.data.message || 'Failed to delete book'
                        );
                    }

                } catch (error) {
                    console.error('Delete book error:', error);
                    utils.showErrorModal(
                        'Error',
                        'An error occurred while deleting the book'
                    );
                } finally {
                    utils.hideLoading();
                }
            }
        );
    },



    // Open share modal
    async openShareModal(bookId) {
        document.getElementById('shareBookId').value = bookId;
        await this.loadAllUsers();
        const modal = new bootstrap.Modal(document.getElementById('shareBookModal'));
        modal.show();
    },

    // Load all users for sharing
    async loadAllUsers() {
        try {
            console.log('Loading users...');

            const response = await utils.apiRequest(CONFIG.ENDPOINTS.USERS, {
                method: 'GET'
            });

            console.log('Users response:', response);

            if (response.ok) {
                // Extract users array from nested response
                const usersArray = Array.isArray(response.data)
                    ? response.data
                    : (response.data.users || []);

                this.allUsers = usersArray;
                const select = document.getElementById('shareUserId');
                const currentUser = utils.getCurrentUser();

                console.log('Current user:', currentUser);
                console.log('All users:', this.allUsers);

                select.innerHTML = '<option value="">Choose a user...</option>';

                if (this.allUsers.length === 0) {
                    select.innerHTML += '<option value="" disabled>No other users available</option>';
                    utils.showAlert('No other users found to share with', 'info');
                    return;
                }

                this.allUsers.forEach(user => {
                    if (user._id !== currentUser._id) {
                        const userName = user.username || user.email || 'Unknown User';
                        select.innerHTML += `<option value="${user._id}">${utils.escapeHtml(userName)}</option>`;
                    }
                });
            } else {
                console.error('Failed to load users:', response);
                utils.showAlert(`Failed to load users: ${response.data.message || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error loading users:', error);
            utils.showAlert(`Error loading users: ${error.message}`, 'danger');
        }
    },

    // Handle share book
    async handleShareBook(event) {
        event.preventDefault();
        utils.showLoading();

        const bookId = document.getElementById('shareBookId').value;
        const userId = document.getElementById('shareUserId').value;

        if (!userId) {
            utils.hideLoading();
            utils.showAlert('Please select a user', 'warning');
            return;
        }

        try {
            const response = await utils.apiRequest(CONFIG.ENDPOINTS.SHARE, {
                method: 'POST',
                body: JSON.stringify({ bookId, userId })
            });

            if (response.ok) {
                // Get the selected user's name for better message
                const selectedUser = this.allUsers.find(u => u._id === userId);
                const userName = selectedUser ? (selectedUser.username || selectedUser.email) : 'user';

                utils.showAlert(`Book shared successfully with ${userName}!`, 'success');

                // Close modal
                const modalElement = document.getElementById('shareBookModal');
                const modal = bootstrap.Modal.getInstance(modalElement);
                if (modal) {
                    modal.hide();
                }

                // Reset form
                document.getElementById('shareForm').reset();

                // Update shared books count on dashboard
                await app.updateDashboardStats();
            } else {
                utils.showAlert(response.data.message || 'Failed to share book', 'danger');
            }
        } catch (error) {
            console.error('Share book error:', error);
            utils.showAlert('Error sharing book', 'danger');
        } finally {
            utils.hideLoading();
        }
    },

    // Load books shared BY current user (to others)
    async loadMySharedBooks() {
        const currentUser = utils.getCurrentUser();

        console.log('Loading my shared books for user:', currentUser);

        if (!currentUser || !currentUser._id) {
            console.error('No user ID found:', currentUser);
            utils.showAlert('User session not found. Please login again.', 'danger');
            setTimeout(() => {
                auth.logout();
            }, 2000);
            return;
        }

        utils.showLoading();
        try {
            const endpoint = CONFIG.ENDPOINTS.SHARED_BOOKS(currentUser._id);
            console.log('Fetching my shared books from:', endpoint);

            const response = await utils.apiRequest(endpoint, {
                method: 'GET'
            });

            console.log('My shared books response:', response);

            if (response.ok) {
                // Extract books array from nested response
                const mySharedBooksArray = Array.isArray(response.data)
                    ? response.data
                    : (response.data.sharedBooks || response.data.books || []);

                // Load all users if not already loaded to get user names
                if (this.allUsers.length === 0) {
                    await this.loadAllUsers();
                }

                console.log('Shared books array:', mySharedBooksArray);

                this.displayMySharedBooks(mySharedBooksArray);
            } else {
                console.error('Failed to load my shared books:', response);
                utils.showAlert(`Failed to load shared books: ${response.data.message || 'Unknown error'}`, 'warning');
                this.displayMySharedBooks([]);
            }
        } catch (error) {
            console.error('Load my shared books error:', error);
            utils.showAlert(`Error loading shared books: ${error.message}`, 'danger');
            this.displayMySharedBooks([]);
        } finally {
            utils.hideLoading();
        }
    },

    // Load shared books (received)
    async loadReceivedBooks() {
        const currentUser = utils.getCurrentUser();

        console.log('Loading received books for user:', currentUser);

        if (!currentUser || !currentUser._id) {
            console.error('No user ID found:', currentUser);
            utils.showAlert('User session not found. Please login again.', 'danger');

            // Redirect to login
            setTimeout(() => {
                auth.logout();
            }, 2000);
            return;
        }

        utils.showLoading();
        try {
            const endpoint = CONFIG.ENDPOINTS.RECEIVED_BOOKS(currentUser._id);
            console.log('Fetching received books from:', endpoint);

            const response = await utils.apiRequest(endpoint, {
                method: 'GET'
            });

            console.log('Received books response:', response);

            if (response.ok) {
                // Extract books array from nested response
                const receivedBooksArray = Array.isArray(response.data)
                    ? response.data
                    : (response.data.receivedBooks || response.data.sharedBooks || []);

                // Load all users if not already loaded to get user names
                if (this.allUsers.length === 0) {
                    await this.loadAllUsers();
                }

                console.log('Received books array:', receivedBooksArray);

                this.displayReceivedBooks(receivedBooksArray);
            } else {
                console.error('Failed to load received books:', response);
                utils.showAlert(`Failed to load received books: ${response.data.message || 'Unknown error'}`, 'warning');
                this.displayReceivedBooks([]);
            }
        } catch (error) {
            console.error('Load received books error:', error);
            utils.showAlert(`Error loading received books: ${error.message}`, 'danger');
            this.displayReceivedBooks([]);
        } finally {
            utils.hideLoading();
        }
    },

    // Display books I've shared with others
    displayMySharedBooks(sharesArray) {
        const grid = document.getElementById('mySharedGrid');

        if (!sharesArray || sharesArray.length === 0) {
            grid.innerHTML = `
                <div class="col-12 empty-state">
                    <i class="bi bi-share"></i>
                    <h3>No shared books yet</h3>
                    <p>Books you share with others will appear here</p>
                </div>
            `;
            return;
        }

        console.log('Displaying shared books:', sharesArray);

        grid.innerHTML = sharesArray.map(item => {
            console.log('Share item:', item);

            // Extract book data - handle different response structures
            const book = item.book || item.bookId || item;

            // Extract shared user data - YOUR API USES "sharedTo"
            let sharedWith = item.sharedTo || item.userId || item.sharedWith || item.receiverId || {};
            let sharedWithName = 'Unknown User';
            let shareId = item._id || item.id;

            // If sharedWith is just an ID string, find the user in allUsers
            if (typeof sharedWith === 'string') {
                const foundUser = this.allUsers.find(u => u._id === sharedWith);
                if (foundUser) {
                    sharedWithName = foundUser.username || foundUser.email || 'Unknown User';
                } else {
                    sharedWithName = `User (${sharedWith.substring(0, 8)}...)`;
                }
            } else if (sharedWith && typeof sharedWith === 'object') {
                // If it's a user object
                sharedWithName = sharedWith.username || sharedWith.email || sharedWith.name || 'Unknown User';
            }

            console.log('Shared with:', sharedWithName);

            return `
                <div class="col-md-6 col-lg-4 col-xl-3">
                    <div class="book-card">
                        <div class="book-card-header">
                            <h5 class="mb-2">${utils.escapeHtml(book.title)}</h5>
                            <p class="mb-1"><small>${utils.escapeHtml(book.author)}</small></p>
                            <span class="badge bg-info">Shared with ${utils.escapeHtml(sharedWithName)}</span>
                        </div>
                        <div class="card-body">
                            <div class="mb-2">
                                <span class="genre-badge">${utils.escapeHtml(book.genre)}</span>
                            </div>
                            <div class="mb-2">
                                <small class="text-muted">Published: ${book.publishedYear}</small>
                            </div>
                            <div class="rating-stars mb-3">
                                ${utils.generateStars(book.rating)}
                            </div>
                            ${book.review ? `<p class="small text-muted">${utils.escapeHtml(utils.truncateText(book.review, 80))}</p>` : ''}
                            ${shareId ? `
                                <div class="mt-3">
                                    <button class="btn btn-sm btn-outline-danger w-100" onclick="books.unshareBook('${shareId}')" title="Unshare">
                                        <i class="bi bi-x-circle"></i> Unshare
                                    </button>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },

    // Display received books
    displayReceivedBooks(booksArray) {
        const grid = document.getElementById('receivedGrid');

        if (!booksArray || booksArray.length === 0) {
            grid.innerHTML = `
                <div class="col-12 empty-state">
                    <i class="bi bi-inbox"></i>
                    <h3>No received books</h3>
                    <p>Books shared with you will appear here</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = booksArray.map(item => {
            const book = item.bookId || item.book || item;
            const sharedBy = item.sharedBy || item.ownerId || {};
            const sharedByName = sharedBy.username || sharedBy.email || 'Someone';

            return `
                <div class="col-md-6 col-lg-4 col-xl-3">
                    <div class="book-card">
                        <div class="book-card-header">
                            <h5 class="mb-2">${utils.escapeHtml(book.title)}</h5>
                            <p class="mb-1"><small>${utils.escapeHtml(book.author)}</small></p>
                            <span class="badge bg-success">Shared by ${utils.escapeHtml(sharedByName)}</span>
                        </div>
                        <div class="card-body">
                            <div class="mb-2">
                                <span class="genre-badge">${utils.escapeHtml(book.genre)}</span>
                            </div>
                            <div class="mb-2">
                                <small class="text-muted">Published: ${book.publishedYear}</small>
                            </div>
                            <div class="rating-stars mb-3">
                                ${utils.generateStars(book.rating)}
                            </div>
                            ${book.review ? `<p class="small text-muted">${utils.escapeHtml(utils.truncateText(book.review, 80))}</p>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },

    // Unshare a book
    async unshareBook(shareId) {
        utils.showConfirmModal(
            'Unshare Book',
            'Are you sure you want to unshare this book? The user will no longer have access to it.',
            async () => {
                utils.showLoading();
                try {
                    const response = await utils.apiRequest(CONFIG.ENDPOINTS.DELETE_SHARE(shareId), {
                        method: 'DELETE'
                    });

                    if (response.ok) {
                        utils.showSuccessModal('Unshared Successfully', 'Book has been unshared successfully!');
                        await this.loadMySharedBooks();
                        await app.updateDashboardStats();
                    } else {
                        utils.showErrorModal('Unshare Failed', response.data.message || 'Failed to unshare book');
                    }
                } catch (error) {
                    console.error('Unshare book error:', error);
                    utils.showErrorModal('Error', 'An error occurred while unsharing the book');
                } finally {
                    utils.hideLoading();
                }
            }
        );
    }
};

// Make books globally accessible
window.books = books;

