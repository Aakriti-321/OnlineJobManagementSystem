
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    Home,
    Search,
    Bookmark,
    ClipboardList,
    UserRound,
    LogOut,
    ChevronDown,
    Pencil
} from 'lucide-react';

import logo from '../../assets/Logo.jpg';
import './JobseekerNavbar.css';

export const NAV_ITEMS = [
    { key: 'dashboard', label: 'Dashboard', Icon: Home },
    { key: 'browseJobs', label: 'Browse Jobs', Icon: Search },
    { key: 'savedJobs', label: 'Saved Jobs', Icon: Bookmark },
    { key: 'applications', label: 'My Applications', Icon: ClipboardList },
    { key: 'profile', label: 'My Profile', Icon: UserRound }
];

const NAV_PATHS = {
    dashboard: '/dashboard',
    browseJobs: '/findjobs',
    savedJobs: '/savedjobs',
    applications: '/myapplications',
    profile: '/myprofile'
};

export default function JobseekerNavbar({
    active,
    user,
    onNavigate,
    onLogout
}) {
    const navigate = useNavigate();

    const [profileOpen, setProfileOpen] = useState(false);
    const profileRef = useRef(null);

    const name =
        user?.full_name ||
        user?.fullname ||
        user?.name ||
        user?.username ||
        'Job Seeker';

    const email = user?.email || '';

    const activeKey = {
        recommended: 'dashboard',
        jobs: 'browseJobs',
        saved: 'savedJobs',
        findJobs: 'browseJobs'
    }[active] || active;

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

        const path = NAV_PATHS[key];

        if (!path) return;

        // Navigate directly, even when no onNavigate prop is supplied.
        navigate(path);

        // Keep compatibility with any existing parent navigation logic.
        if (onNavigate) {
            onNavigate(key);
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
        <header className="jobSeekerHeader">
            <div className="jobSeekerNav">
                <div className="jobSeekerNavContainer">

                    {/* LOGO */}
                    <div
                        className="jobSeekerLogoContainer"
                        onClick={() => handleNavigation('dashboard')}
                        role="button"
                        tabIndex={0}
                    >
                        <img
                            src={logo}
                            alt="Online Job Portal"
                            className="jobSeekerLogo"
                        />

                        <div className="jobSeekerLogoText">
                            <span className="jobSeekerBrandName">
                                Online Job Portal System
                            </span>

                            <span className="jobSeekerBrandSubtitle">
                                Find Your Dream Job
                            </span>
                        </div>
                    </div>

                    {/* NAVIGATION */}
                    <nav className="jobSeekerNavLinks">
                        {NAV_ITEMS.map(({ key, label, Icon }) => (
                            <button
                                key={key}
                                type="button"
                                className={`jobSeekerNavButton ${
                                    activeKey === key ? 'active' : ''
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
                        className="jobSeekerProfileWrapper"
                        ref={profileRef}
                    >
                        <button
                            type="button"
                            className="jobSeekerProfileButton"
                            onClick={() => setProfileOpen((previous) => !previous)}
                            aria-expanded={profileOpen}
                        >
                            <div className="jobSeekerAvatar">
                                <UserRound size={21} />
                            </div>

                            <div className="jobSeekerUserInfo">
                                <span className="jobSeekerUserName">
                                    {name}
                                </span>

                                <span className="jobSeekerUserEmail">
                                    {email}
                                </span>
                            </div>

                            <ChevronDown
                                size={16}
                                className={`profileArrow ${
                                    profileOpen ? 'open' : ''
                                }`}
                            />
                        </button>

                        {/* PROFILE DROPDOWN */}
                        {profileOpen && (
                            <div className="jobSeekerProfileDropdown">
                                <div className="profileDropdownHeader">
                                    <div className="jobSeekerAvatar large">
                                        <UserRound size={24} />
                                    </div>

                                    <div className="profileDropdownUserText">
                                        <strong>{name}</strong>
                                        <span>{email}</span>
                                    </div>
                                </div>

                                <div className="profileDropdownDivider" />

                                <button
                                    type="button"
                                    className="profileDropdownItem"
                                    onClick={() => handleNavigation('profile')}
                                >
                                    <Pencil size={16} />
                                    Edit Profile
                                </button>

                                <button
                                    type="button"
                                    className="profileDropdownItem logoutItem"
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
