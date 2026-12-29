
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Building2,
    Briefcase,
    MapPin,
    Eye,
    Users,
    X,
    DollarSign
} from 'lucide-react';

import AdminNavbar from './Adminnavbar';
import './Admindashboard.css';

const API = 'http://localhost:5000/api';
const SERVER = 'http://localhost:5000';

// Get job title
const getJobTitle = (job) => {
    return job.role_name || 'Untitled Job';
};

// Get company name
const getCompanyName = (company, job) =>
    company?.company_name ||
    company?.name ||
    job?.company_name ||
    'Unknown Company';

// Get company logo URL
const getLogoUrl = (company) => {
    if (!company) return null;

    const value =
        company.logo ||
        company.logo_url ||
        company.company_logo;

    if (!value) return null;

    if (
        value.startsWith('http://') ||
        value.startsWith('https://') ||
        value.startsWith('data:')
    ) {
        return value;
    }

    if (value.startsWith('/')) {
        return `${SERVER}${value}`;
    }

    if (value.startsWith('uploads/')) {
        return `${SERVER}/${value}`;
    }

    return `${SERVER}/uploads/company-logos/${value}`;
};

// Company logo
const CompanyLogo = ({ company, size = 52 }) => {
    const [failed, setFailed] = useState(false);
    const imageUrl = getLogoUrl(company);

    useEffect(() => {
        setFailed(false);
    }, [imageUrl]);

    if (!imageUrl || failed) {
        return (
            <div
                className="adminCompanyLogoFallback"
                style={{ width: size, height: size }}
            >
                <Building2 size={size * 0.45} />
            </div>
        );
    }

    return (
        <img
            src={imageUrl}
            alt="Company logo"
            className="adminCompanyLogoImage"
            style={{ width: size, height: size }}
            onError={() => setFailed(true)}
        />
    );
};

// Status badge
const StatusBadge = ({ status }) => {
    const active =
        String(status || 'active').toLowerCase() === 'active';

    return (
        <span className={`adminStatusBadge ${active ? 'active' : 'closed'}`}>
            <span className="adminStatusDot" />
            {active ? 'Active' : 'Closed'}
        </span>
    );
};

// Format database field labels
const formatLabel = (key) =>
    key
        .replace(/_/g, ' ')
        .replace(/([A-Z])/g, ' $1')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

// Format values
const formatValue = (value) => {
    if (value === null || value === undefined || value === '') {
        return 'Not provided';
    }

    if (Array.isArray(value)) {
        return value.join(', ');
    }

    if (typeof value === 'object') {
        return JSON.stringify(value, null, 2);
    }

    return String(value);
};

// Hidden fields
const hiddenJobFields = [
    'company',
    'company_id',
    'company_logo',
    'logo',
    'logo_url'
];

const hiddenCompanyFields = [
    'password',
    'password_hash',
    'token',
    'reset_token',
    'logo',
    'logo_url',
    'company_logo'
];

const AdminDashboard = () => {
    const navigate = useNavigate();

    // Get logged-in user
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user') || '{}');
        } catch {
            return {};
        }
    });

    // Logout
    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser({});
        navigate('/', { replace: true });
    };

    const [stats, setStats] = useState({});
    const [jobs, setJobs] = useState([]);
    const [companies, setCompanies] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedJob, setSelectedJob] = useState(null);

    const [companyFilter, setCompanyFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');

    const token = localStorage.getItem('token');

    // Fetch dashboard data
    const fetchData = async () => {
        try {
            setLoading(true);
            setError('');

            if (!token) {
                navigate('/', { replace: true });
                return;
            }

            const headers = {
                Authorization: `Bearer ${token}`
            };

            const [
                dashboardRes,
                jobsRes,
                companiesRes
            ] = await Promise.all([
                fetch(`${API}/jobs/admin/dashboard`, { headers }),
                fetch(`${API}/jobs/admin/pending`, { headers }),
                fetch(`${API}/company/admin/all`, { headers })
            ]);

            if (
                dashboardRes.status === 401 ||
                dashboardRes.status === 403 ||
                jobsRes.status === 401 ||
                jobsRes.status === 403 ||
                companiesRes.status === 401 ||
                companiesRes.status === 403
            ) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                navigate('/', { replace: true });
                return;
            }

            if (!dashboardRes.ok || !jobsRes.ok || !companiesRes.ok) {
                throw new Error(
                    'Failed to fetch dashboard information.'
                );
            }

            const dashboardData = await dashboardRes.json();
            const jobsData = await jobsRes.json();
            const companiesData = await companiesRes.json();

            setStats(dashboardData);

            setJobs(
                Array.isArray(jobsData)
                    ? jobsData
                    : jobsData.jobs || []
            );

            setCompanies(
                Array.isArray(companiesData)
                    ? companiesData
                    : companiesData.companies || []
            );

        } catch (err) {
            console.error('Dashboard error:', err);
            setError(err.message || 'Something went wrong.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Match job with company
    const getJobCompany = (job) => {
        if (job.company && typeof job.company === 'object') {
            return job.company;
        }

        return companies.find((company) =>
            String(company.company_id) === String(job.company_id) ||
            String(company.id) === String(job.company_id) ||
            (
                job.company_name &&
                (
                    company.company_name === job.company_name ||
                    company.name === job.company_name
                )
            )
        ) || {
            company_name: job.company_name || 'Unknown Company',
            logo: job.company_logo || job.logo || job.logo_url
        };
    };

    // Unique companies
    const jobCompanies = [
        ...new Set(
            jobs
                .map((job) =>
                    getCompanyName(getJobCompany(job), job)
                )
                .filter((name) => name !== 'Unknown Company')
        )
    ];

    // Applicant count
    const getApplicantCount = (job) =>
        Number(
            job.applicant_count ??
            job.total_applicants ??
            job.applications_count ??
            job.applications?.length ??
            0
        );

    // Filter jobs
    const filteredJobs = jobs.filter((job) => {
        const companyName = getCompanyName(getJobCompany(job), job);
        const status = String(job.status || 'active').toLowerCase();

        const matchesCompany =
            companyFilter === 'all' ||
            companyName === companyFilter;

        const matchesStatus =
            statusFilter === 'all' ||
            status === statusFilter;

        return matchesCompany && matchesStatus;
    });

    // Dashboard statistics
    const statCards = [
        {
            title: 'TOTAL JOBS',
            value: stats.totalJobs ?? jobs.length,
            Icon: Briefcase
        },
        {
            title: 'CLOSED JOBS',
            value:
                stats.closedJobs ??
                jobs.filter(
                    (job) =>
                        String(job.status).toLowerCase() === 'closed'
                ).length,
            Icon: Eye
        },
        {
            title: 'TOTAL APPLICATIONS',
            value:
                stats.totalApplications ??
                stats.totalApplication ??
                jobs.reduce(
                    (total, job) =>
                        total + getApplicantCount(job),
                    0
                ),
            Icon: Users
        },
        {
            title: 'TOTAL COMPANIES',
            value: stats.totalCompanies ?? companies.length,
            Icon: Building2
        }
    ];

    // Job details
    const jobFields = selectedJob
        ? Object.entries(selectedJob).filter(
            ([key, value]) =>
                !hiddenJobFields.includes(key) &&
                value !== null &&
                value !== undefined &&
                typeof value !== 'object'
        )
        : [];

    const selectedCompany = selectedJob
        ? getJobCompany(selectedJob)
        : null;

    const companyFields = selectedCompany
        ? Object.entries(selectedCompany).filter(
            ([key, value]) =>
                !hiddenCompanyFields.includes(key) &&
                value !== null &&
                value !== undefined &&
                typeof value !== 'object'
        )
        : [];

    // Render job card
    const renderJobCard = (job) => {
        const company = getJobCompany(job);
        const companyName = getCompanyName(company, job);

        return (
            <article
                className="adminOverviewJobCard"
                key={job.job_id || job.id}
            >
                <div className="adminOverviewJobTop">
                    <CompanyLogo company={company} size={54} />

                    <div className="adminOverviewJobInfo">
                        <h3>{getJobTitle(job)}</h3>
                        <p>{companyName}</p>
                    </div>
                </div>

                <div className="adminJobLocation">
                    <MapPin size={15} />
                    <span>
                        {job.location || 'Location not specified'}
                    </span>
                </div>

                <div className="adminOverviewJobMeta">
                    <div className="adminApplicantCount">
                        <Users size={16} />
                        <span>
                            {getApplicantCount(job)} Applicants
                        </span>
                    </div>

                    <StatusBadge status={job.status} />
                </div>

                <div className="adminOverviewJobActions">
                    <button
                        type="button"
                        className="adminViewDetailsButton"
                        onClick={() => setSelectedJob(job)}
                    >
                        <Eye size={16} />
                        View Details
                    </button>

                    <button
                        type="button"
                        className="adminViewApplicantsButton"
                        onClick={() =>
                            navigate(
                                `/admin/${job.job_id || job.id}/applicants`
                            )
                        }
                    >
                        <Users size={16} />
                        View Applicants
                    </button>
                </div>
            </article>
        );
    };

    return (
        <div className="portalDashboard">

            <AdminNavbar onLogout={handleLogout} />

            <main className="portalMain">

                {/* Dashboard heading */}
                <div className="portalHeading">
                    <div>
                        <h1>Dashboard</h1>
                        <p>
                            Welcome back, {user?.username || user?.name || 'Admin'}!
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="adminDashboardError">
                        {error}
                    </div>
                )}

                {/* Statistics */}
                <div className="adminStatsGrid">
                    {statCards.map(({ title, value, Icon }) => (
                        <div className="adminStatCard" key={title}>
                            <div className="adminStatCardInfo">
                                <p>{title}</p>
                                <h2>{value}</h2>
                            </div>

                            <div className="adminStatIcon">
                                <Icon size={24} />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Recent jobs */}
                <section className="adminRecentJobsSection">

                    <div className="adminSectionHeading">
                        <div>
                            <h2>Recent Jobs</h2>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="adminJobFilters">

                        <div className="adminFilterGroup">
                            <label>Company</label>

                            <select
                                value={companyFilter}
                                onChange={(e) =>
                                    setCompanyFilter(e.target.value)
                                }
                            >
                                <option value="all">
                                    All Companies
                                </option>

                                {jobCompanies.map((company) => (
                                    <option key={company} value={company}>
                                        {company}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="adminFilterGroup">
                            <label>Status</label>

                            <select
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
                            >
                                <option value="all">All Status</option>
                                <option value="active">Active</option>
                                <option value="closed">Closed</option>
                            </select>
                        </div>

                    </div>

                    {/* Job cards */}
                    {loading ? (
                        <div className="adminLoading">
                            Loading dashboard...
                        </div>
                    ) : filteredJobs.length === 0 ? (
                        <div className="adminEmptyState">
                            <Briefcase size={38} />
                            <h3>No jobs found</h3>
                            <p>
                                There are no jobs matching your filters.
                            </p>
                        </div>
                    ) : (
                        <div className="adminOverviewJobsGrid">
                            {filteredJobs.map(renderJobCard)}
                        </div>
                    )}

                </section>
            </main>

            {/* Job details modal */}
            {selectedJob && (
                <div
                    className="adminModalOverlay"
                    onClick={() => setSelectedJob(null)}
                >
                    <div
                        className="adminJobDetailsModal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="adminModalHeader">
                            <div>
                                <span className="adminModalEyebrow">
                                    JOB INFORMATION
                                </span>

                                <h2>Job Details</h2>

                                <p>
                                    Complete information about this vacancy.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="adminModalClose"
                                onClick={() => setSelectedJob(null)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="adminModalBody">

                            {/* Job overview */}
                            <div className="adminModalJobOverview">
                                <CompanyLogo
                                    company={selectedCompany}
                                    size={68}
                                />

                                <div className="adminModalJobMainInfo">
                                    <h3>{getJobTitle(selectedJob)}</h3>

                                    <p>
                                        {getCompanyName(
                                            selectedCompany,
                                            selectedJob
                                        )}
                                    </p>

                                    <div className="adminModalLocation">
                                        <MapPin size={14} />
                                        {selectedJob.location ||
                                            'Location not specified'}
                                    </div>
                                </div>

                                <StatusBadge status={selectedJob.status} />
                            </div>

                            {/* Quick information */}
                            <div className="adminModalQuickInfo">

                                <div className="adminQuickInfoItem">
                                    <div className="adminQuickInfoIcon">
                                        <Users size={19} />
                                    </div>

                                    <div>
                                        <span>Applicants</span>
                                        <strong>
                                            {getApplicantCount(selectedJob)}
                                        </strong>
                                    </div>
                                </div>

                                <div className="adminQuickInfoItem">
                                    <div className="adminQuickInfoIcon">
                                        <Briefcase size={19} />
                                    </div>

                                    <div>
                                        <span>Job Type</span>
                                        <strong>
                                            {selectedJob.job_type ||
                                                selectedJob.employment_type ||
                                                'Not specified'}
                                        </strong>
                                    </div>
                                </div>

                                <div className="adminQuickInfoItem">
                                    <div className="adminQuickInfoIcon">
                                        <DollarSign size={19} />
                                    </div>

                                    <div>
                                        <span>Salary</span>
                                        <strong>
                                            {selectedJob.salary ||
                                                selectedJob.salary_range ||
                                                'Not specified'}
                                        </strong>
                                    </div>
                                </div>

                            </div>

                            {/* Job information */}
                            <section className="adminModalSection">
                                <div className="adminModalSectionHeading">
                                    <div className="adminModalSectionIcon">
                                        <Briefcase size={17} />
                                    </div>

                                    <div>
                                        <h3>Job Information</h3>
                                        <p>
                                            Details about this job posting
                                        </p>
                                    </div>
                                </div>

                                <div className="adminDetailsGrid">
                                    {jobFields.map(([key, value]) => (
                                        <div
                                            className={`adminDetailItem ${
                                                [
                                                    'description',
                                                    'requirements',
                                                    'responsibilities',
                                                    'qualifications'
                                                ].includes(key.toLowerCase())
                                                    ? 'wide'
                                                    : ''
                                            }`}
                                            key={key}
                                        >
                                            <span>{formatLabel(key)}</span>
                                            <p>{formatValue(value)}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* Company information */}
                            <section className="adminModalSection">
                                <div className="adminModalSectionHeading">
                                    <div className="adminModalSectionIcon">
                                        <Building2 size={17} />
                                    </div>

                                    <div>
                                        <h3>Company Information</h3>
                                        <p>
                                            Information about the posting company
                                        </p>
                                    </div>
                                </div>

                                <div className="adminModalCompanyHeader">
                                    <CompanyLogo
                                        company={selectedCompany}
                                        size={48}
                                    />

                                    <div>
                                        <h4>
                                            {getCompanyName(
                                                selectedCompany,
                                                selectedJob
                                            )}
                                        </h4>

                                        <span>Registered Company</span>
                                    </div>
                                </div>

                                <div className="adminDetailsGrid">
                                    {companyFields.map(([key, value]) => (
                                        <div
                                            className="adminDetailItem"
                                            key={key}
                                        >
                                            <span>{formatLabel(key)}</span>
                                            <p>{formatValue(value)}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                        </div>

                        {/* Modal footer */}
                        <div className="adminModalFooter">
                            <button
                                type="button"
                                className="adminModalCancelButton"
                                onClick={() => setSelectedJob(null)}
                            >
                                Close
                            </button>

                            <button
                                type="button"
                                className="adminViewApplicantsButton"
                                onClick={() => {
                                    const id =
                                        selectedJob.job_id ||
                                        selectedJob.id;

                                    setSelectedJob(null);
                                    navigate(`/admin/${id}/applicants`);
                                }}
                            >
                                <Users size={16} />
                                View Applicants
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
};

export default AdminDashboard;
