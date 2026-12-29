import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Building2, Briefcase, LogOut, Users, ClipboardList } from 'lucide-react';
import logo from '../../assets/Logo.jpg';
import './AdminNavbar.css';

const ADMIN_NAV_ITEMS = [
    { key: 'overview', path: '/admin', label: 'Dashboard', Icon: Home },
    { key: 'users', path: '/admin/users', label: 'Users', Icon: Users },
    { key: 'companies', path: '/admin/companies', label: 'Companies', Icon: Building2 },
    { key: 'jobs', path: '/admin/jobs', label: 'Jobs', Icon: Briefcase },
    { key: 'applications', path: '/admin/applications', label: 'Applications', Icon: ClipboardList }
];

const AdminNavbar = ({ onLogout }) => {
    const navigate = useNavigate();
    const { pathname } = useLocation();

    // Dashboard needs an exact match, other tabs also match their sub-pages
    const isActive = (path) => {
        const current = pathname.replace(/\/+$/, '');

        if (path === '/admin') return current === path;

        return current === path || current.startsWith(`${path}/`);
    };

    return (
        <header className="companyHeader">
            <div className="companyNav">
                <div className="companyNavContainer">

                    <div className="companyLogoContainer">
                        <img
                            src={logo}
                            alt="Online Job Portal"
                            className="companyLogo"
                        />

                        <div className="companyLogoText">
                            <span className="companyBrandName">
                                Online Job Portal System
                            </span>
                            <span className="companyBrandSubtitle">
                                Find your dream job
                            </span>
                        </div>
                    </div>

                    <nav className="companyNavLinks">
                        {ADMIN_NAV_ITEMS.map(({ key, path, label, Icon }) => (
                            <button
                                key={key}
                                type="button"
                                className={`companyNavButton ${
                                    isActive(path) ? 'active' : ''
                                }`}
                                onClick={() => navigate(path)}
                            >
                                <Icon size={18} />
                                <span>{label}</span>
                            </button>
                        ))}
                    </nav>

                    <button
                        type="button"
                        className="companyLogoutButton"
                        onClick={onLogout}
                    >
                        <LogOut size={17} />
                        Logout
                    </button>

                </div>
            </div>
        </header>
    );
};

export default AdminNavbar;
