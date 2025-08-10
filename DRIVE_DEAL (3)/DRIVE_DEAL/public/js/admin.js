class AdminManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    async init() {
        await this.checkAdminStatus();
        this.setupEventListeners();
    }

    async checkAdminStatus() {
        const token = localStorage.getItem('jwtToken');
        if (!token) return;

        try {
            const response = await fetch('/api/me', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const user = await response.json();
            if (user.is_admin) {
                this.currentUser = user;
                this.showAdminUI();
            }
        } catch (error) {
            console.error('Admin check failed:', error);
        }
    }

    showAdminUI() {
        document.getElementById('admin-link').classList.remove('hidden');
    }

    setupEventListeners() {
        document.getElementById('admin-link')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.loadAdminDashboard();
        });
    }

    async loadAdminDashboard() {
        try {
            const [users, listings, reports] = await Promise.all([
                this.fetchAdminData('/api/admin/users'),
                this.fetchAdminData('/api/admin/listings'),
                this.fetchAdminData('/api/admin/reports')
            ]);

            this.renderAdminDashboard(users, listings, reports);
            showPage('admin');
        } catch (error) {
            console.error('Admin dashboard error:', error);
            alert('Failed to load admin dashboard');
        }
    }

    async fetchAdminData(endpoint) {
        const response = await fetchWithAuth(endpoint);
        if (!response.ok) throw new Error('Failed to fetch data');
        return response.json();
    }

    renderAdminDashboard(users, listings, reports) {
        this.renderUsersSection(users);
        this.renderListingsSection(listings);
        this.renderReportsSection(reports);
    }

    renderUsersSection(users) {
        const container = document.getElementById('users-container');
        container.innerHTML = `
            <div class="admin-section-header">
                <h3>User Management</h3>
                <button class="btn btn-primary" id="add-user-btn">Add User</button>
            </div>
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Username</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(user => `
                        <tr>
                            <td>${user.id}</td>
                            <td>${user.username}</td>
                            <td>${user.email}</td>
                            <td>${user.is_active ? 'Active' : 'Inactive'}</td>
                            <td class="action-buttons">
                                <button class="btn btn-sm btn-edit" data-user-id="${user.id}">Edit</button>
                                <button class="btn btn-sm btn-delete" data-user-id="${user.id}">Delete</button>
                                ${user.id !== this.currentUser.id ? `
                                    <button class="btn btn-sm btn-toggle-status" data-user-id="${user.id}">
                                        ${user.is_active ? 'Deactivate' : 'Activate'}
                                    </button>
                                ` : ''}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        // Add event listeners for user actions
        container.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => this.showEditUserForm(e.target.dataset.userId));
        });

        container.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => this.deleteUser(e.target.dataset.userId));
        });

        container.querySelectorAll('.btn-toggle-status').forEach(btn => {
            btn.addEventListener('click', (e) => this.toggleUserStatus(e.target.dataset.userId));
        });

        document.getElementById('add-user-btn').addEventListener('click', () => this.showAddUserForm());
    }

    renderListingsSection(listings) {
        const container = document.getElementById('admin-listings-container');
        container.innerHTML = `
            <div class="admin-section-header">
                <h3>Listing Management</h3>
                <button class="btn btn-primary" id="refresh-listings-btn">Refresh</button>
            </div>
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Make/Model</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${listings.map(listing => `
                        <tr>
                            <td>${listing.id}</td>
                            <td>${listing.make} ${listing.model}</td>
                            <td>€${listing.price.toLocaleString()}</td>
                            <td>${listing.is_active ? 'Active' : 'Inactive'}</td>
                            <td class="action-buttons">
                                <button class="btn btn-sm btn-edit" data-listing-id="${listing.id}">Edit</button>
                                <button class="btn btn-sm btn-delete" data-listing-id="${listing.id}">Delete</button>
                                <button class="btn btn-sm btn-toggle-status" data-listing-id="${listing.id}">
                                    ${listing.is_active ? 'Deactivate' : 'Activate'}
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        // Add event listeners for listing actions
        container.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => this.showEditListingForm(e.target.dataset.listingId));
        });

        container.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => this.deleteListing(e.target.dataset.listingId));
        });

        container.querySelectorAll('.btn-toggle-status').forEach(btn => {
            btn.addEventListener('click', (e) => this.toggleListingStatus(e.target.dataset.listingId));
        });

        document.getElementById('refresh-listings-btn').addEventListener('click', () => this.loadAdminDashboard());
    }

    renderReportsSection(reports) {
        const container = document.getElementById('admin-reports-container');
        container.innerHTML = `
            <div class="admin-section-header">
                <h3>Report Management</h3>
            </div>
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Reporter</th>
                        <th>Reported User</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${reports.map(report => `
                        <tr>
                            <td>${report.id}</td>
                            <td>${report.reporter_name}</td>
                            <td>${report.reported_user_name}</td>
                            <td>${report.reason.substring(0, 50)}${report.reason.length > 50 ? '...' : ''}</td>
                            <td class="status-${report.status.toLowerCase()}">${report.status}</td>
                            <td class="action-buttons">
                                <button class="btn btn-sm btn-view" data-report-id="${report.id}">View</button>
                                ${report.status === 'Pending' ? `
                                    <button class="btn btn-sm btn-resolve" data-report-id="${report.id}">Resolve</button>
                                ` : ''}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        // Add event listeners for report actions
        container.querySelectorAll('.btn-view').forEach(btn => {
            btn.addEventListener('click', (e) => this.viewReportDetails(e.target.dataset.reportId));
        });

        container.querySelectorAll('.btn-resolve').forEach(btn => {
            btn.addEventListener('click', (e) => this.resolveReport(e.target.dataset.reportId));
        });
    }

    // User Management Functions
    async showAddUserForm() {
        // Implement user creation form modal
        console.log('Show add user form');
    }

    async showEditUserForm(userId) {
        // Implement user edit form modal
        console.log('Show edit user form for:', userId);
    }

    async deleteUser(userId) {
        if (!confirm('Are you sure you want to delete this user?')) return;

        try {
            const response = await fetchWithAuth(`/api/admin/users/${userId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.loadAdminDashboard();
                alert('User deleted successfully');
            } else {
                throw new Error('Failed to delete user');
            }
        } catch (error) {
            console.error('Delete user error:', error);
            alert('Failed to delete user');
        }
    }

    async toggleUserStatus(userId) {
        try {
            const response = await fetchWithAuth(`/api/admin/users/${userId}/toggle-status`, {
                method: 'POST'
            });

            if (response.ok) {
                this.loadAdminDashboard();
            } else {
                throw new Error('Failed to toggle user status');
            }
        } catch (error) {
            console.error('Toggle user status error:', error);
            alert('Failed to update user status');
        }
    }

    // Listing Management Functions
    async showEditListingForm(listingId) {
        // Implement listing edit form
        console.log('Show edit listing form for:', listingId);
    }

    async deleteListing(listingId) {
        if (!confirm('Are you sure you want to delete this listing?')) return;

        try {
            const response = await fetchWithAuth(`/api/admin/listings/${listingId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.loadAdminDashboard();
                alert('Listing deleted successfully');
            } else {
                throw new Error('Failed to delete listing');
            }
        } catch (error) {
            console.error('Delete listing error:', error);
            alert('Failed to delete listing');
        }
    }

    async toggleListingStatus(listingId) {
        try {
            const response = await fetchWithAuth(`/api/admin/listings/${listingId}/toggle-status`, {
                method: 'POST'
            });

            if (response.ok) {
                this.loadAdminDashboard();
            } else {
                throw new Error('Failed to toggle listing status');
            }
        } catch (error) {
            console.error('Toggle listing status error:', error);
            alert('Failed to update listing status');
        }
    }

    // Report Management Functions
    async viewReportDetails(reportId) {
        try {
            const response = await fetchWithAuth(`/api/admin/reports/${reportId}`);
            const report = await response.json();

            // Show report details in a modal
            console.log('Report details:', report);
            // Implement modal display here
        } catch (error) {
            console.error('View report error:', error);
            alert('Failed to load report details');
        }
    }

    async resolveReport(reportId) {
        if (!confirm('Mark this report as resolved?')) return;

        try {
            const response = await fetchWithAuth(`/api/admin/reports/${reportId}/resolve`, {
                method: 'POST'
            });

            if (response.ok) {
                this.loadAdminDashboard();
                alert('Report resolved successfully');
            } else {
                throw new Error('Failed to resolve report');
            }
        } catch (error) {
            console.error('Resolve report error:', error);
            alert('Failed to resolve report');
        }
    }
}

// Initialize Admin Manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('admin-page')) {
        new AdminManager();
    }
});