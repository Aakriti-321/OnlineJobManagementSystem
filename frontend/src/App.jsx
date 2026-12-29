
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { X } from 'lucide-react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import HomePage from './Home/HomePage.jsx';
import JobsPage from './Home/JobsPage.jsx';
import CompaniesPage from './Home/CompaniesPage.jsx';
import AuthPage from './AuthPage.jsx';

import AdminDashboard from './dashboards/admin/AdminDashboard.jsx';
import ManageUsers from './dashboards/admin/ManageUsers.jsx';
import ManageCompanies from './dashboards/admin/ManageCompanies.jsx';
import ManageJobs from './dashboards/admin/ManageJobs.jsx';
import AdminApplications from './dashboards/admin/AdminApplications.jsx';
import JobApplicants from './dashboards/admin/JobApplicants.jsx';
import CompanyDashboard from './dashboards/company/CompanyDashboard.jsx';

import JobSeekerDashboard from './dashboards/jobseeker/JobseekerDashboard.jsx';
import FindJob from './dashboards/jobseeker/FindJob.jsx';
import SavedJobs from './dashboards/jobseeker/SavedJobs.jsx';
import MyApplications from './dashboards/jobseeker/MyApplications.jsx';
import MyProfile from './dashboards/jobseeker/MyProfile.jsx';

export default function App() {
    const location = useLocation();
    const navigate = useNavigate();
    const authOpen = ['/login', '/register'].includes(location.pathname);
    let user = null;
    try {
        user = localStorage.getItem('token')
            ? JSON.parse(localStorage.getItem('user') || 'null')
            : null;
    } catch {
        user = null;
    }
    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('savedJobs');
        navigate('/', { replace: true });
    };
    const protectedPage = (role, page) => {
        if (!user) return <Navigate to="/login" replace />;
        if (user.role !== role) return <Navigate to="/" replace />;
        return page;
    };
    useEffect(() => {
        if (!authOpen) return;

        const closeOnEscape = (event) => {
            if (event.key === 'Escape') navigate('/');
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', closeOnEscape);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', closeOnEscape);
        };
    }, [authOpen, navigate]);

    const background = authOpen
        ? { ...location, pathname: '/' }
        : location;

    return (
        <>
            <Routes location={background}>

                {/* PUBLIC PAGES */}
                <Route path="/" element={<HomePage />} />
                <Route path="/jobs" element={<JobsPage />} />
                <Route path="/companies" element={<CompaniesPage />} />
                <Route path="/login" element={<HomePage />} />
                <Route path="/register" element={<HomePage />} />

                {/* ADMIN */}
                <Route path="/admin" element={protectedPage('admin', <AdminDashboard />)} />
                <Route path="/admin/users" element={protectedPage('admin', <ManageUsers />)} />
                <Route path="/admin/companies" element={protectedPage('admin', <ManageCompanies />)} />
                <Route path="/admin/jobs" element={protectedPage('admin', <ManageJobs />)} />
                <Route
    path="/admin/:id/applicants"
    element={<JobApplicants />}
/>
                <Route path="/admin/applications" element={protectedPage('admin', <AdminApplications onLogout={logout} />)} />

                {/* COMPANY */}
                <Route path="/company" element={protectedPage('company', <CompanyDashboard user={user} onLogout={logout} />)} />

                {/* JOBSEEKER */}
                <Route path="/dashboard" element={protectedPage('user', <JobSeekerDashboard user={user} onLogout={logout} />)} />
                <Route path="/findjobs" element={protectedPage('user', <FindJob user={user} onLogout={logout} />)} />
                <Route path="/savedjobs" element={protectedPage('user', <SavedJobs user={user} onLogout={logout} />)} />
                <Route path="/myapplications" element={protectedPage('user', <MyApplications onLogout={logout} />)} />
                <Route path="/myprofile" element={protectedPage('user', <MyProfile user={user} onLogout={logout} />)} />

                {/* UNKNOWN ROUTES */}
                <Route path="*" element={<Navigate to="/" replace />} />

            </Routes>

            {/* LOGIN / REGISTER MODAL */}
            {authOpen && (
                <div
                    className="authOverlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) navigate('/');
                    }}
                >
                    <div
                        className="authDialog"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Account access"
                    >
                        <button
                            className="authClose"
                            aria-label="Close login"
                            onClick={() => navigate('/')}
                        >
                            <X size={21} />
                        </button>

                        <AuthPage
                            key={location.pathname}
                            initialLogin={location.pathname === '/login'}
                        />
                    </div>
                </div>
            )}

            {/* TOAST NOTIFICATIONS */}
            <ToastContainer
                position="top-right"
                autoClose={3000}
                newestOnTop
                theme="light"
            />
        </>
    );
}
