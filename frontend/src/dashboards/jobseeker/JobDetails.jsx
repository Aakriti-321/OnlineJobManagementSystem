
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import {
    Building2,
    MapPin,
    Briefcase,
    Banknote,
    CalendarDays,
    ArrowLeft,
    FileText,
    CheckCircle
} from 'lucide-react';

import JobseekerNavbar from './JobseekerNavbar.jsx';
import './FindJob.css';

const SERVER = 'http://localhost:5000';

const getLogoUrl = (logo) => {
    if (!logo) return '';
    if (logo.startsWith('http')) return logo;
    if (logo.startsWith('/')) return `${SERVER}${logo}`;
    if (logo.startsWith('uploads/')) return `${SERVER}/${logo}`;
    return `${SERVER}/uploads/company-logos/${logo}`;
};

const displayList = (value) => {
    if (Array.isArray(value)) {
        return value.length ? value.join('\n') : 'Not specified.';
    }

    return value || 'Not specified.';
};

const formatDate = (date) => {
    if (!date) return 'Not specified';
    return new Date(date).toLocaleDateString();
};

export default function JobDetails({ user, onNavigate, onLogout }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [job, setJob] = useState(location.state?.job || null);
    const [loading, setLoading] = useState(!location.state?.job);
    const [applying, setApplying] = useState(false);
    const [imageError, setImageError] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [error, setError] = useState('');

    let currentUser = user;

    if (!currentUser) {
        try {
            currentUser = JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            currentUser = null;
        }
    }

    useEffect(() => {
        if (location.state?.job) {
            setJob(location.state.job);
            setLoading(false);
            return;
        }

        const fetchJob = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await fetch(`${SERVER}/api/jobs/${id}`);
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Unable to load job details.');
                }

                setJob(data.job || data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchJob();
    }, [id, location.state]);

    const handleApply = async () => {
        if (!confirmed) {
            setError('Please confirm your application details first.');
            return;
        }

        try {
            const token = localStorage.getItem('token');

            if (!token) {
                navigate('/login');
                return;
            }

            setApplying(true);
            setError('');

            const response = await fetch(
                `${SERVER}/api/application/apply/${id}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Application submission failed.'
                );
            }

            navigate('/myapplications', {
                replace: true,
                state: {
                    successMessage:
                        data.message || 'Application submitted successfully!'
                }
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setApplying(false);
        }
    };

    if (loading) {
        return (
            <>
                <JobseekerNavbar
                    active="browseJobs"
                    user={currentUser}
                    onNavigate={onNavigate}
                    onLogout={onLogout}
                />
                <div className="applyJobMessage">Loading job details...</div>
            </>
        );
    }

    if (!job) {
        return (
            <>
                <JobseekerNavbar
                    active="browseJobs"
                    user={currentUser}
                    onNavigate={onNavigate}
                    onLogout={onLogout}
                />
                <div className="applyJobMessage">
                    <h2>Job not found</h2>
                    <p>{error || 'This job may no longer be available.'}</p>
                    <button onClick={() => navigate('/find-jobs')}>
                        Browse Jobs
                    </button>
                </div>
            </>
        );
    }

    const companyName = job.company_name || job.company || 'Company';
    const logoUrl = getLogoUrl(job.company_logo);

    return (
        <>
            <JobseekerNavbar
                active="browseJobs"
                user={currentUser}
                onNavigate={onNavigate}
                onLogout={onLogout}
            />

            <main className="applyJobPage">
                <button
                    className="applyBackButton"
                    onClick={() => navigate('/find-jobs')}
                >
                    <ArrowLeft size={18} />
                    Back to Jobs
                </button>

                <div className="applyJobLayout">
                    <section className="applyJobDetails">
                        <div className="applyCompanyHeader">
                            <div className="applyCompanyLogo">
                                {logoUrl && !imageError ? (
                                    <img
                                        src={logoUrl}
                                        alt={`${companyName} logo`}
                                        onError={() => setImageError(true)}
                                    />
                                ) : (
                                    <Building2 size={35} />
                                )}
                            </div>

                            <div>
                                <h2>{companyName}</h2>
                                <span>Job Opportunity</span>
                            </div>
                        </div>

                        <h1>{job.role_name || job.title}</h1>

                        <div className="applyJobInfo">
                            <span>
                                <MapPin size={17} />
                                {job.location || 'Not specified'}
                            </span>

                            <span>
                                <Briefcase size={17} />
                                {job.job_type || 'Not specified'}
                            </span>

                            <span>
                                <Banknote size={17} />
                                {job.salary
                                    ? `${Number(job.salary).toLocaleString()} ${job.salary_type || ''}`
                                    : 'Salary not specified'}
                            </span>

                            <span>
                                <CalendarDays size={17} />
                                Deadline: {formatDate(job.deadline)}
                            </span>
                        </div>

                        <div className="applyJobDescription">
                            <h3>About the Job</h3>
                            <p>{job.overview || job.description || 'No description available.'}</p>

                            <h3>Required Skills / Tech Stack</h3>
                            <p>{displayList(job.tech_stack)}</p>

                            <h3>Responsibilities</h3>
                            <p>{displayList(job.responsibilities)}</p>

                            <h3>Requirements</h3>
                            <p>{displayList(job.job_criteria)}</p>

                            <h3>Education</h3>
                            <p>{displayList(job.education)}</p>

                            <h3>Experience</h3>
                            <p>{job.experience || 'Not specified.'}</p>

                            <h3>Number of Openings</h3>
                            <p>{job.openings || 'Not specified.'}</p>
                        </div>
                    </section>

                    <aside className="applyJobForm">
                        <div className="applyFormIcon">
                            <FileText size={28} />
                        </div>

                        <h2>Apply for this Job</h2>

                        <p>
                            Review the job information before submitting
                            your application.
                        </p>

                        <div className="applyFormSummary">
                            <span>Position</span>
                            <strong>{job.role_name || job.title}</strong>

                            <span>Company</span>
                            <strong>{companyName}</strong>

                            <span>Applicant</span>
                            <strong>
                                {currentUser?.full_name ||
                                    currentUser?.fullname ||
                                    currentUser?.name ||
                                    'Logged-in user'}
                            </strong>

                            <span>Email</span>
                            <strong>{currentUser?.email || 'Not available'}</strong>
                        </div>

                        <label className="applyConfirmation">
                            <input
                                type="checkbox"
                                checked={confirmed}
                                onChange={(e) => setConfirmed(e.target.checked)}
                            />
                            <span>
                                I confirm that my profile information is
                                accurate and I want to apply for this job.
                            </span>
                        </label>

                        {error && (
                            <div className="applyError">{error}</div>
                        )}

                        <button
                            className="applySubmitButton"
                            type="button"
                            disabled={applying || !confirmed}
                            onClick={handleApply}
                        >
                            {applying ? 'Submitting...' : 'Submit Application'}
                        </button>

                        <div className="applyPrivacyNote">
                            <CheckCircle size={15} />
                            Your application will be sent to the company.
                        </div>
                    </aside>
                </div>
            </main>
        </>
    );
}
