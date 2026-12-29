import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
    Users,
    Search,
    Eye,
    Trash2,
    X,
    Mail,
    Phone,
    FileText,
    UserRound,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    AlertTriangle
} from 'lucide-react';
import './ManageUser.css';

import AdminNavbar from './AdminNavbar';
const API = 'http://localhost:5000/api';

const ManageUsers = ({ onLogout }) => {
    const navigate = useNavigate();

    // States
    const [users, setUsers] = useState([]);
    const [totalUsers, setTotalUsers] = useState(0);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedUser, setSelectedUser] = useState(null);
    const [deleteUser, setDeleteUser] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const token = localStorage.getItem('token');

    // Fetch users
    const fetchUsers = async () => {
        try {
            setLoading(true);
            setError('');

            const params = new URLSearchParams({
                search,
                page: String(page),
                limit: '10'
            });

            const response = await fetch(
                `${API}/user/admin/users?${params}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Failed to load users');
            }

            setUsers(Array.isArray(data.users) ? data.users : []);
            setTotalUsers(data.total || 0);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            setError(err.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [search, page]);

    // Search users
    const handleSearch = (value) => {
        setSearch(value);
        setPage(1);
    };

    // Delete user
    const handleDelete = async () => {
        if (!deleteUser) return;

        try {
            setDeleting(true);

            const response = await fetch(
                `${API}/user/admin/users/${deleteUser.id}`,
                {
                    method: 'DELETE',
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Could not delete user');
            }

            const deletedUsername = deleteUser.username || 'User';

            setDeleteUser(null);
            setSelectedUser(null);

            toast.success(`${deletedUsername} has been deleted successfully!`);

            if (users.length === 1 && page > 1) {
                setPage(current => current - 1);
            } else {
                await fetchUsers();
            }
        } catch (err) {
            toast.error(err.message || 'Failed to delete user');
        } finally {
            setDeleting(false);
        }
    };

    // View resume
    const handleResume = async (id) => {
        try {
            const response = await fetch(`${API}/user/resume/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(data.message || 'Could not open resume');
            }

            const blob = await response.blob();
            const fileURL = window.URL.createObjectURL(blob);

            window.open(fileURL, '_blank', 'noopener,noreferrer');

            setTimeout(() => {
                window.URL.revokeObjectURL(fileURL);
            }, 60000);
        } catch (err) {
            toast.error(err.message || 'Could not open resume');
        }
    };

    // Logout
    const handleLogout = () => {
        if (onLogout) {
            onLogout();
        } else {
            localStorage.removeItem('token');
            navigate('/');
        }
    };

    return (
        <div className="manageUsersPage">

            <AdminNavbar onLogout={handleLogout} />

            {/* Main Content */}
            <main className="manageUsersMain">

                <div className="manageUsersHeading">
                    <div>
                        <h1>Manage Users</h1>
                        <p className="manageUsersSubtitle">
                            View and manage registered job seeker accounts.
                        </p>
                    </div>
                </div>

               

                <div className="manageUsersToolbar">
                    <div className="manageUsersSearch">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search by username or email..."
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => handleSearch('')}
                                aria-label="Clear search"
                            >
                                <X size={17} />
                            </button>
                        )}
                    </div>

                    <span className="manageUsersCount">
                        {totalUsers} user{totalUsers !== 1 ? 's' : ''} found
                    </span>
                </div>

                <section className="manageUsersTableCard">

                    {loading ? (
                        <div className="manageUsersMessage">
                            <RefreshCw className="manageSpinner" size={25} />
                            <p>Loading users...</p>
                        </div>
                    ) : error ? (
                        <div className="manageUsersMessage manageError">
                            <AlertTriangle size={25} />
                            <p>{error}</p>
                            <button onClick={fetchUsers}>Try Again</button>
                        </div>
                    ) : users.length === 0 ? (
                        <div className="manageUsersMessage">
                            <Users size={35} />
                            <h3>No users found</h3>
                            <p>Try searching with a different username or email.</p>
                        </div>
                    ) : (
                        <div className="manageUsersTableScroll">
                            <table className="manageUsersTable">
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Email Address</th>
                                        <th>Phone</th>
                                        <th>Resume</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {users.map((item) => (
                                        <tr key={item.id}>
                                            <td>
                                                <div className="manageUserIdentity">
                                                    <div className="manageUserAvatar">
                                                        {(item.username || 'U').charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <strong>{item.username || 'Unknown'}</strong>
                                                        <small>User ID: {item.id}</small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>{item.email || 'Not provided'}</td>
                                            <td>{item.phone || 'Not provided'}</td>

                                            <td>
                                                {item.resume ? (
                                                    <button
                                                        className="manageResumeButton"
                                                        onClick={() => handleResume(item.id)}
                                                    >
                                                        <FileText size={15} />
                                                        View Resume
                                                    </button>
                                                ) : (
                                                    <span className="manageNoResume">
                                                        Not uploaded
                                                    </span>
                                                )}
                                            </td>

                                            <td>
                                                <div className="manageUserActions">
                                                    <button
                                                        className="manageViewButton"
                                                        title="View details"
                                                        onClick={() => setSelectedUser(item)}
                                                    >
                                                        <Eye size={17} />
                                                    </button>
                                                    <button
                                                        className="manageDeleteButton"
                                                        title="Delete user"
                                                        onClick={() => setDeleteUser(item)}
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    
                </section>
            </main>

            {/* User Details Modal */}
            {selectedUser && (
                <div
                    className="manageModalOverlay"
                    onClick={() => setSelectedUser(null)}
                >
                    <div
                        className="manageUserModal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="manageModalHeader">
                            <div>
                                <h2>User Details</h2>
                                <p>Complete registered user information</p>
                            </div>
                            <button
                                className="manageModalClose"
                                onClick={() => setSelectedUser(null)}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="manageUserProfile">
                            <div className="manageUserLargeAvatar">
                                {(selectedUser.username || 'U').charAt(0).toUpperCase()}
                            </div>
                            <h3>{selectedUser.username || 'Unknown User'}</h3>
                            <span>Job Seeker</span>
                        </div>

                        <div className="manageUserDetailList">
                            <div>
                                <Mail size={19} />
                                <section>
                                    <small>Email Address</small>
                                    <strong>{selectedUser.email || 'Not provided'}</strong>
                                </section>
                            </div>

                            <div>
                                <Phone size={19} />
                                <section>
                                    <small>Phone Number</small>
                                    <strong>{selectedUser.phone || 'Not provided'}</strong>
                                </section>
                            </div>

                            <div>
                                <UserRound size={19} />
                                <section>
                                    <small>Account ID</small>
                                    <strong>{selectedUser.id}</strong>
                                </section>
                            </div>

                            <div>
                                <FileText size={19} />
                                <section>
                                    <small>Resume</small>
                                    {selectedUser.resume ? (
                                        <button
                                            className="manageModalResume"
                                            onClick={() => handleResume(selectedUser.id)}
                                        >
                                            View uploaded resume
                                        </button>
                                    ) : (
                                        <strong>Not uploaded</strong>
                                    )}
                                </section>
                            </div>
                        </div>

                        <button
                            className="manageModalDelete"
                            onClick={() => setDeleteUser(selectedUser)}
                        >
                            <Trash2 size={17} />
                            Delete User
                        </button>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteUser && (
                <div
                    className="manageModalOverlay"
                    onClick={() => !deleting && setDeleteUser(null)}
                >
                    <div
                        className="manageDeleteModal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="manageDeleteIcon">
                            <AlertTriangle size={27} />
                        </div>

                        <h2>Delete User?</h2>

                        <p>
                            Are you sure you want to permanently delete
                            <strong> {deleteUser.username}</strong>?
                            This action cannot be undone.
                        </p>

                        <div className="manageDeleteActions">
                            <button
                                className="manageCancelDelete"
                                disabled={deleting}
                                onClick={() => setDeleteUser(null)}
                            >
                                Cancel
                            </button>
                            <button
                                className="manageConfirmDelete"
                                disabled={deleting}
                                onClick={handleDelete}
                            >
                                <Trash2 size={16} />
                                {deleting ? 'Deleting...' : 'Delete User'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                pauseOnHover
                theme="light"
            />
        </div>
    );
};

export default ManageUsers;