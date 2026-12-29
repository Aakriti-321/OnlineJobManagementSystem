
import React, { useEffect, useState } from 'react';

import {
    Briefcase,
    Users,
    CheckCircle,
    Clock
} from 'lucide-react';

import CompanyNavbar from './CompanyNavbar';
import PostJob from './PostJob';
import ManageJob from './ManageJob';
import CompanyProfile from './CompanyProfile';
import Application from './Application';

import './CompanyDashboard.css';

const API = 'http://localhost:5000/api';

export default function CompanyDashboard({ user, onLogout }) {
    const [active, setActive] = useState('dashboard');
    const [editingJob, setEditingJob] = useState(null);
    const [stats, setStats] = useState({});
    const [jobs, setJobs] = useState([]);
    const [company, setCompany] = useState(null);
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const token = localStorage.getItem('token');

    const savedUser = JSON.parse(localStorage.getItem('user') || '{}');

    const companyUser = {
        ...savedUser,
        ...user
    };

    const companyName =
        company?.name ||
        companyUser?.company_name ||
        companyUser?.companyName ||
        companyUser?.name ||
        companyUser?.username ||
        'Company';

    const companyEmail =
        company?.email ||
        companyUser?.company_email ||
        companyUser?.email ||
        '';

    const navbarUser = {
        ...companyUser,
        name: companyName,
        email: companyEmail
    };

    // LOAD DASHBOARD DATA
    const loadDashboard = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await fetch(`${API}/company/dashboard`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to load dashboard.'
                );
            }

            setStats(data.stats || {});
            setCompany(data.company || null);
            setJobs(Array.isArray(data.jobs) ? data.jobs : []);
            setApplications(
                Array.isArray(data.applications)
                    ? data.applications
                    : []
            );

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    // NAVIGATION
    const handleNavigate = (key) => {
        setEditingJob(null);
        setActive(key);
    };

    // LOGOUT
    const handleLogout = () => {
        if (onLogout) {
            onLogout();
        } else {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/';
        }
    };

    // DASHBOARD STATISTICS
    const statCards = [
        {
            label: 'Total Jobs',
            value: stats.total_jobs ?? jobs.length,
            Icon: Briefcase,
            color: 'blue'
        },
        {
            label: 'Active Jobs',
            value: stats.active_jobs ??
                jobs.filter(job => job.status === 'active').length,
            Icon: CheckCircle,
            color: 'green'
        },
        {
            label: 'Total Applicants',
            value: stats.applicants ?? applications.length,
            Icon: Users,
            color: 'purple'
        },
        {
            label: 'Pending Applications',
            value: stats.pending_applications ??
                applications.filter(app => app.status === 'Applied').length,
            Icon: Clock,
            color: 'orange'
        }
    ];

    return (
        <div className="portalDashboard">

            {/* COMPANY NAVBAR */}
            <CompanyNavbar
                active={active}
                user={navbarUser}
                onNavigate={handleNavigate}
                onLogout={handleLogout}
            />

            <main className="portalMain">

                <section className="portalHeading">
                </section>

                {error && (
                    <p role="alert" className="companyDashError">
                        {error}
                    </p>
                )}

                {loading ? (
                    <div className="dashboardLoading">
                        Loading company information...
                    </div>
                ) : (
                    <>

                        {/* DASHBOARD */}
                        {active === 'dashboard' && (
                            <section className="dashboardStatGrid">
                                {statCards.map(item => (
                                    <article
                                        className={`dashboardStat ${item.color}`}
                                        key={item.label}
                                    >
                                        <div className="statIcon">
                                            <item.Icon size={23} />
                                        </div>

                                        <div className="statInfo">
                                            <span>{item.label}</span>
                                            <strong>{item.value}</strong>
                                        </div>
                                    </article>
                                ))}
                            </section>
                        )}

                        {/* POST JOB */}
                        {active === 'postJob' && (
                            <PostJob
                                token={token}
                                job={editingJob}
                                onSuccess={async () => {
                                    setEditingJob(null);
                                    await loadDashboard();
                                    setActive('jobs');
                                }}
                                onCancel={() => {
                                    setEditingJob(null);
                                    setActive('jobs');
                                }}
                            />
                        )}

                        {/* MANAGE JOBS */}
                        {active === 'jobs' && (
                            <ManageJob
                                jobs={jobs}
                                token={token}
                                onChanged={loadDashboard}
                                onAdd={() => {
                                    setEditingJob(null);
                                    setActive('postJob');
                                }}
                                onEdit={job => {
                                    setEditingJob(job);
                                    setActive('postJob');
                                }}
                            />
                        )}

                        {/* COMPANY PROFILE */}
                        {active === 'profile' && (
                            <CompanyProfile
                                user={user}
                                company={company}
                                token={token}
                                onSuccess={loadDashboard}
                            />
                        )}

                        {/* APPLICANTS */}
                        {active === 'applicants' && (
                            <Application />
                        )}

                    </>
                )}

            </main>
        </div>
    );
}
