
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    Home,
    Briefcase,
    PlusCircle,
    ClipboardList,
    Building2,
    LogOut,
    ChevronDown,
    Pencil
} from 'lucide-react';

import logo from '../../assets/Logo.jpg';
import './CompanyNavbar.css';

export const NAV_ITEMS = [
    { key: 'dashboard', label: 'Dashboard', Icon: Home },
    { key: 'postJob', label: 'Post a Job', Icon: PlusCircle },
    { key: 'jobs', label: 'Manage Jobs', Icon: Briefcase },
    { key: 'applicants', label: 'Applicants', Icon: ClipboardList },
    { key: 'profile', label: 'Company Profile', Icon: Building2 }
];

const NAV_PATHS = {
    dashboard: '/company',
    postJob: '/company/post-job',
    jobs: '/company/manage-jobs',
    applicants: '/company/applicants',
    profile: '/company/profile'
};

export default function CompanyNavbar({
    active,
    user,
    onNavigate,
    onLogout
}) {
    const navigate = useNavigate();

    const [profileOpen, setProfileOpen] = useState(false);
    const profileRef = useRef(null);
const name =
    user?.company_name ||
    user?.company?.name ||
    user?.name ||
    user?.full_name ||
    user?.fullname ||
    'Company';

const email =
    user?.company_email ||
    user?.company?.email ||
    user?.email ||
    '';

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {
                setProfileOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleNavigation = (key) => {
        setProfileOpen(false);

        if (onNavigate) {
            onNavigate(key);
        } else {
            const path = NAV_PATHS[key];
            if (path) navigate(path);
        }
    };

    const handleLogout = () => {
        setProfileOpen(false);

        if (onLogout) {
            onLogout();
        } else {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            navigate('/', { replace: true });
        }
    };

    return (
        <header className="companyHeader">
            <div className="companyNav">
                <div className="companyNavContainer">

                    {/* LOGO */}
                    <div
                        className="companyLogoContainer"
                        onClick={() => handleNavigation('dashboard')}
                        role="button"
                        tabIndex={0}
                    >
                        <img
                            src={logo}
                            alt="Online Job Portal Logo"
                            className="companyLogo"
                        />

                        <div className="companyLogoText">
                            <span className="companyBrandName">
                                Online Job Portal System
                            </span>

                            <span className="companyBrandSubtitle">
                                Find Your Dream Job
                            </span>
                        </div>
                    </div>

                    {/* NAVIGATION */}
                    <nav className="companyNavLinks">
                        {NAV_ITEMS.map(({ key, label, Icon }) => (
                            <button
                                type="button"
                                key={key}
                                className={`companyNavButton ${
                                    active === key ? 'active' : ''
                                }`}
                                onClick={() => handleNavigation(key)}
                            >
                                <Icon size={17} strokeWidth={1.9} />
                                <span>{label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* PROFILE */}
                    <div
                        className="companyProfileWrapper"
                        ref={profileRef}
                    >
                        <button
                            type="button"
                            className="companyProfileButton"
                            onClick={() => setProfileOpen(previous => !previous)}
                            aria-expanded={profileOpen}
                        >
                            <div className="companyAvatar">
                                <Building2 size={21} />
                            </div>

                            <div className="companyUserInfo">
                                <span className="companyUserName">
                                    {name}
                                </span>

                                <span className="companyUserEmail">
                                    {email}
                                </span>
                            </div>

                            <ChevronDown
                                size={16}
                                className={`companyProfileArrow ${
                                    profileOpen ? 'open' : ''
                                }`}
                            />
                        </button>

                        {/* PROFILE DROPDOWN */}
                        {profileOpen && (
                            <div className="companyProfileDropdown">

                                <div className="companyDropdownHeader">
                                    <div className="companyAvatar large">
                                        <Building2 size={24} />
                                    </div>

                                    <div className="companyDropdownUserText">
                                        <strong>{name}</strong>
                                        <span>{email}</span>
                                    </div>
                                </div>

                                <div className="companyDropdownDivider" />

                                <button
                                    type="button"
                                    className="companyDropdownItem"
                                    onClick={() => handleNavigation('profile')}
                                >
                                    <Pencil size={16} />
                                    Edit Profile
                                </button>

                                <button
                                    type="button"
                                    className="companyDropdownItem companyLogoutItem"
                                    onClick={handleLogout}
                                >
                                    <LogOut size={16} />
                                    Logout
                                </button>

                            </div>
                        )}
                    </div>

                </div>
            </div>
        </header>
    );
}
