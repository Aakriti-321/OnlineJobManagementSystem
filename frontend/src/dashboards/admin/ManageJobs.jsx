
import {
    Briefcase,
    Building2,
    Eye,
    Trash2,
    X
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import AdminNavbar from './AdminNavbar';
import './AdminDashboard.css';
import './ManageJobs.css';

const SERVER = 'http://localhost:5000';
const API = `${SERVER}/api`;

// Format date
const formatDate = (value) => {
    if (!value) return 'Not provided';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString();
};

// Format salary
const formatSalary = (salary, type) => {
    if (salary === null || salary === undefined || salary === '') {
        return 'Not provided';
    }

    const amount = Number(salary).toLocaleString();

    return type ? `${amount} (${type})` : amount;
};

// Convert values into arrays
const toList = (value) => {
    if (Array.isArray(value)) return value;

    return value
        ? String(value).split(',').map(item => item.trim()).filter(Boolean)
        : [];
};

// Get company logo URL
const getLogoUrl = (value) => {
    if (!value) return null;

    if (/^(https?:|data:)/.test(value)) return value;

    const path = value.replace(/^\/+/, '');

    return path.startsWith('uploads/')
        ? `${SERVER}/${path}`
        : `${SERVER}/uploads/company-logos/${path}`;
};

// Company logo component
const CompanyLogo = ({ src }) => {
    const [failed, setFailed] = useState(false);

    return src && !failed ? (
        <img
            src={src}
            alt="Company logo"
            className="adminCompanyLogoImage manageJobLogo"
            onError={() => setFailed(true)}
        />
    ) : (
        <div className="adminCompanyLogoFallback manageJobLogo">
            <Building2 size={26} />
        </div>
    );
};

const ManageJobs = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/', { replace: true });
    };

    // States
    const [jobs, setJobs] = useState([]);
    const [companies, setCompanies] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selected, setSelected] = useState(null);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Fetch jobs and companies
    useEffect(() => {

        const loadJobs = async () => {
            try {
                const headers = {
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                };

                const [jobsRes, companiesRes] = await Promise.all([
                    fetch(`${API}/jobs/admin/pending`, { headers }),
                    fetch(`${API}/company/admin/all`, { headers })
                ]);

                if (!jobsRes.ok || !companiesRes.ok) {
                    throw new Error('Failed to load jobs.');
                }

                const jobsData = await jobsRes.json();
                const companiesData = await companiesRes.json();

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
                setError(err.message || 'Something went wrong.');
            } finally {
                setLoading(false);
            }
        };

        loadJobs();

    }, []);

    // Open job details popup
    const openDetails = (job, companyName) => {

        const details = [
            ['Location', job.location],
            ['Job type', job.job_type],
            ['Experience', job.experience],
            ['Salary', formatSalary(job.salary, job.salary_type)],
            ['Openings', job.openings],
            ['Education', toList(job.education).join(', ')],
            ['Posted on', formatDate(job.post_date || job.created_at)],
            ['Deadline', formatDate(job.deadline)],
            ['Tech stack', toList(job.tech_stack).join(', ')],
            ['Overview', job.overview],
            ['Responsibilities', job.responsibilities],
            ['Job criteria', toList(job.job_criteria).join(', ')]
        ];

        setSelected({
            job,
            companyName,
            details
        });
    };

    // Delete job
    const handleDelete = async () => {

        if (!toDelete) return;

        try {
            setDeleting(true);

            const response = await fetch(
                `${API}/jobs/admin/${toDelete.job_id}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem('token')}`
                    }
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok || data.success === false) {
                throw new Error(
                    data.message || 'Could not delete job.'
                );
            }

            // Remove deleted job from the list
            setJobs(prev =>
                prev.filter(job => job.job_id !== toDelete.job_id)
            );

            // Close popups
            setToDelete(null);

            if (selected?.job.job_id === toDelete.job_id) {
                setSelected(null);
            }

            toast.success('Job deleted successfully!');

        } catch (err) {
            toast.error(
                err.message || 'Could not delete job.'
            );
        } finally {
            setDeleting(false);
        }
    };

    // Render job card
    const renderJob = (job) => {

        const company =
            companies.find(
                c => String(c.company_id) === String(job.company_id)
            ) || job.company || {};

        const companyName =
            job.company_name || company.name || 'Unknown Company';

        const status = String(job.status || 'active').toLowerCase();

        const skills = toList(job.tech_stack);

        return (
            <article
                className="adminOverviewJobCard"
                key={job.job_id}
            >

                {/* Job heading */}
                <div className="adminOverviewJobTop">

                    <CompanyLogo
                        src={getLogoUrl(
                            company.logo || job.company_logo
                        )}
                    />

                    <div className="adminOverviewJobInfo">

                        <h3>
                            {job.role_name || 'Untitled Job'}
                        </h3>

                        <p>
                            Posted by <strong>{companyName}</strong>
                        </p>

                    </div>

                    {/* Job status */}
                    <span
                        className={`adminStatusBadge manageJobStatus ${
                            status === 'closed' ? 'closed' : 'active'
                        }`}
                    >
                        {status === 'closed' ? 'Closed' : 'Active'}
                    </span>

                </div>

                {/* Skills */}
                <div className="manageJobSkills">

                    {skills.length > 0 ? (
                        skills.map((skill, index) => (
                            <span key={`${skill}-${index}`}>
                                {skill}
                            </span>
                        ))
                    ) : (
                        <span>No skills provided</span>
                    )}

                </div>

                {/* Action buttons */}
                <div className="adminOverviewJobActions manageJobActions">

                    <button
                        type="button"
                        className="adminViewDetailsButton"
                        onClick={() => openDetails(job, companyName)}
                    >
                        <Eye size={16} />
                        View Details
                    </button>

                    <button
                        type="button"
                        className="adminViewDetailsButton manageJobDelete"
                        onClick={() => setToDelete(job)}
                    >
                        <Trash2 size={16} />
                        Delete
                    </button>

                </div>

            </article>
        );
    };

    return (
        <div className="portalDashboard manageJobsPage">

           <AdminNavbar onLogout={handleLogout} />

            <main className="portalMain">

                {/* Page heading */}
                <div className="portalHeading">

                    <div>
                        <h1>Manage Jobs</h1>
                        <p>
                            Manage all job postings and their details.
                        </p>
                    </div>

                </div>

                {/* Job list */}
                {error ? (

                    <div className="adminDashboardError">
                        {error}
                    </div>

                ) : loading ? (

                    <div className="adminLoading">
                        Loading jobs...
                    </div>

                ) : jobs.length === 0 ? (

                    <div className="adminEmptyState">
                        <Briefcase size={38} />
                        <h3>No jobs found</h3>
                        <p>There are currently no job postings.</p>
                    </div>

                ) : (

                    <div className="manageJobsGrid">
                        {jobs.map(renderJob)}
                    </div>

                )}

            </main>

            {/* =================================
                VIEW JOB DETAILS MODAL
            ================================= */}

            {selected && (

                <div
                    className="adminModalOverlay"
                    onClick={() => setSelected(null)}
                >

                    <div
                        className="adminJobDetailsModal"
                        onClick={e => e.stopPropagation()}
                    >

                        {/* Modal heading */}
                        <div className="adminModalHeader">

                            <div>
                                <h2>
                                    {selected.job.role_name || 'Untitled Job'}
                                </h2>

                                <p>
                                    Posted by {selected.companyName}
                                </p>
                            </div>

                            {/* Close button */}
                            <button
                                type="button"
                                className="adminModalClose"
                                aria-label="Close details"
                                onClick={() => setSelected(null)}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        {/* All job information */}
                        <div className="adminModalBody">

                            <div className="adminDetailsGrid">

                                {selected.details.map(([label, value]) => (

                                    <div
                                        className={`adminDetailItem ${
                                            String(value ?? '').length > 40
                                                ? 'wide'
                                                : ''
                                        }`}
                                        key={label}
                                    >

                                        <span>{label}</span>

                                        <p>
                                            {value !== null &&
                                            value !== undefined &&
                                            value !== ''
                                                ? value
                                                : 'Not provided'}
                                        </p>

                                    </div>

                                ))}

                            </div>

                        </div>

                        {/* Modal footer */}
                        <div className="adminModalFooter">

                            <button
                                type="button"
                                className="adminViewDetailsButton"
                                onClick={() => setSelected(null)}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* =================================
                DELETE CONFIRMATION MODAL
            ================================= */}

            {toDelete && (

                <div
                    className="adminModalOverlay"
                    onClick={() => {
                        if (!deleting) setToDelete(null);
                    }}
                >

                    <div
                        className="adminJobDetailsModal manageJobConfirm"
                        onClick={e => e.stopPropagation()}
                    >

                        <div className="adminModalHeader">

                            <div>
                                <h2>Delete job?</h2>
                                <p>This action cannot be undone.</p>
                            </div>

                            <button
                                type="button"
                                className="adminModalClose"
                                aria-label="Close"
                                disabled={deleting}
                                onClick={() => setToDelete(null)}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        <p>
                            Are you sure you want to permanently delete{' '}
                            <strong>
                                {toDelete.role_name || 'this job'}
                            </strong>?
                        </p>

                        <div className="adminOverviewJobActions">

                            <button
                                type="button"
                                className="adminViewDetailsButton"
                                disabled={deleting}
                                onClick={() => setToDelete(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="adminViewDetailsButton manageJobDelete"
                                disabled={deleting}
                                onClick={handleDelete}
                            >
                                <Trash2 size={16} />

                                {deleting
                                    ? 'Deleting...'
                                    : 'Delete Job'}
                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* Toast notifications */}
            <ToastContainer
                position="top-right"
                autoClose={3000}
                newestOnTop
                closeOnClick
                pauseOnHover
                theme="light"
            />

        </div>
    );
};

export default ManageJobs;
