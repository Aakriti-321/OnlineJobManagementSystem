import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {BriefcaseBusiness,MapPin,Clock,Wallet,Building2,  CalendarDays, Eye, Send,CheckCircle2, Star,Sparkles,X} from 'lucide-react';
import JobseekerNavbar from './JobseekerNavbar.jsx';
import './JobseekerDashboard.css';

const API = 'http://localhost:5000/api';
const SERVER = 'http://localhost:5000';
export default function JobseekerDashboard({active = 'dashboard',user,stats = {},recentJobs,onNavigate,onLogout,onViewJob}) {
    const navigate = useNavigate();

    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState('');

    const [appliedJobs, setAppliedJobs] = useState([]);
    const [applyingJobs, setApplyingJobs] = useState([]);
    const [message, setMessage] = useState('');

    const [selectedJob, setSelectedJob] = useState(null);
    const [matches, setMatches] = useState([]);
    const [matchLoading, setMatchLoading] = useState(true);
    const [matchError, setMatchError] = useState('');
    const [hasSkills, setHasSkills] = useState(true);
    const [matchRefresh, setMatchRefresh] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setMatchLoading(true); setMatchError('');
        fetch(API + '/jobs/recommended?focus=skills', {
            headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
            signal: controller.signal
        }).then(async response => {
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Could not load recommendations.');
            return data;
        }).then(data => { setMatches(data.jobs || []); setHasSkills(data.hasSkills); })
          .catch(error => { if (error.name !== 'AbortError') setMatchError(error.message); })
          .finally(() => { if (!controller.signal.aborted) setMatchLoading(false); });
        return () => controller.abort();
    }, [matchRefresh]);

    const [savedJobs, setSavedJobs] = useState([]);
    const [savingJob, setSavingJob] = useState(null);

    const getJobId = (job) => job?.job_id || job?.id;

    // login info stored
    const storedUser = (() => {
        try {
            return JSON.parse(localStorage.getItem('user') || '{}');
        } catch {
            return {};
        }
    })();

    const currentUser = user || storedUser;
    useEffect(() => {
        const controller = new AbortController();
        const headers = { Authorization: 'Bearer ' + localStorage.getItem('token') };
        fetch(API + '/savedjobs', { headers, signal: controller.signal })
            .then(r => { if (!r.ok) throw new Error('Could not load saved jobs.'); return r.json(); })
            .then(data => setSavedJobs((data.savedJobs || []).map(job => job.job_id)))
            .catch(err => { if (err.name !== 'AbortError') setMessage(err.message); });
        fetch(API + '/application/user', { headers, signal: controller.signal })
            .then(r => { if (!r.ok) throw new Error('Could not load applications.'); return r.json(); })
            .then(data => setAppliedJobs((data.applications || []).map(job => job.job_id)))
            .catch(err => { if (err.name !== 'AbortError') setMessage(err.message); });
        return () => controller.abort();
    }, []);

    const name =
        currentUser?.fullname ||
        currentUser?.full_name ||
        currentUser?.name ||
        currentUser?.username ||
        'User';

    // Fetch jobs
    useEffect(() => {
        const fetchJobs = async () => {
            try {
                setLoading(true);
                setFetchError('');

                const response = await fetch(`${API}/jobs`);
                const contentType = response.headers.get('content-type');

                if (!contentType || !contentType.includes('application/json')) {
                    throw new Error('The jobs API did not return JSON. Check your backend route.');
                }

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Unable to load jobs.');
                }

                const jobList = Array.isArray(data.jobs) ? data.jobs : [];
                setJobs(jobList);

            } catch (error) {
                console.error('Dashboard jobs error:', error);
                setFetchError(error.message || 'Could not load jobs.');
                setJobs([]);
            } finally {
                setLoading(false);
            }
        };

        fetchJobs();
    }, []);

    // Save or remove a job
    const handleToggleSave = async (job) => {
        const jobId = getJobId(job);
        if (!jobId || savingJob !== null) return;
        const saved = savedJobs.includes(jobId);
        setSavingJob(jobId);
        try {
            const response = await fetch(API + '/savedjobs/job/' + jobId, {
                method: saved ? 'DELETE' : 'PUT',
                headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Could not update saved jobs.');
            setSavedJobs(previous => saved ? previous.filter(id => id !== jobId) : [...previous, jobId]);
        } catch (err) { setMessage(err.message); }
        finally { setSavingJob(null); }
    };

    // Company logo URL
    const getLogoUrl = (logo) => {
        if (!logo) return '';
        if (logo.startsWith('http')) return logo;
        if (logo.startsWith('/')) return `${SERVER}${logo}`;
        if (logo.startsWith('uploads/')) return `${SERVER}/${logo}`;

        return `${SERVER}/uploads/company-logos/${logo}`;
    };

    // Apply for job
    const handleApply = async (job) => {
        const jobId = getJobId(job);

        if (!jobId) {
            setMessage('Job ID is missing.');
            return;
        }

        if (appliedJobs.includes(jobId) || applyingJobs.includes(jobId)) {
            return;
        }
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/');
            return;
        }
        try {
            setApplyingJobs(previous => [...previous, jobId]);
            setMessage('');

            const response = await fetch(
                `${API}/application/apply/${jobId}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || 'Unable to apply for this job.');
            }
            setAppliedJobs(previous =>
                previous.includes(jobId) ? previous : [...previous, jobId]
            );
            setMessage('Application submitted successfully!');
        } catch (error) {
            setMessage(error.message);
        } finally {
            setApplyingJobs(previous =>
                previous.filter(id => id !== jobId)
            );
        }
    };

    // Open details popup instead of navigating away
    const handleViewDetails = (job) => {
        setMessage('');
        setSelectedJob(job);
        onViewJob?.(job);
    };
    const closeDetails = () => {
        setSelectedJob(null);
        setMessage('');
    };
    useEffect(() => {
        if (!selectedJob) return;

        const handleEscape = (event) => {
            if (event.key === 'Escape') closeDetails();
        };

        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [selectedJob]);

    const cards = [
        {
            key: 'applications',
            label: 'My Applications',
            value: stats.applications ?? appliedJobs.length,
            Icon: Send
        },
        {
            key: 'savedJobs',
            label: 'Saved Jobs',
            value: savedJobs.length,
            Icon: BriefcaseBusiness
        }
    ];
    const renderList = (value) => {
        if (Array.isArray(value)) {
            return value.length ? (
                <ul>
                    {value.map((item, index) => (
                        <li key={index}>{typeof item === 'string' ? item : item?.name || JSON.stringify(item)}</li>
                    ))}
                </ul>
            ) : <p>Not specified.</p>;
        }

        return value ? <p>{value}</p> : <p>Not specified.</p>;
    };

    return (
        <>
            <JobseekerNavbar
                active={active}
                user={currentUser}
                onNavigate={onNavigate}
                onLogout={onLogout}
            />

            <main className="jsd">

                {/* WELCOME */}
                <section className="jsdWelcome">
                    <div>
                        <span className="jsdWelcomeLabel">
                            JOB SEEKER DASHBOARD
                        </span>

                        <h1>Welcome back, {name}!</h1>

                        <p>
                            Discover opportunities and take the next step
                            towards your dream career.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="jsdBrowseButton"
                        onClick={() => navigate('/findjobs')}
                    >
                        <BriefcaseBusiness size={17} />
                        Explore Jobs
                    </button>
                   
                </section>

                {/* STATISTICS */}
                <section className="jsdStats">
                    {cards.map(({ key, label, value, Icon }) => (
                        <button
                            type="button"
                            key={key}
                            className="jsdStatCard"
                            onClick={() => onNavigate ? onNavigate(key) : navigate(key === 'savedJobs' ? '/savedjobs' : '/myapplications')}
                        >
                            <div className="jsdStatIcon">
                                <Icon size={23} />
                            </div>

                            <div>
                                <strong>{value}</strong>
                                <span>{label}</span>
                            </div>
                        </button>
                    ))}
                </section>

                <section className="jsdRecommendations">
                    <div className="jsdSectionHeading">
                        <div><span className="jsdSectionLabel">PERSONALIZED FOR YOU</span>
                            <h2>Recommended Jobs</h2><p>Opportunities ranked by how closely they match your profile skills.</p></div>
                        {!!matches.length && <button className="jsdViewAll" onClick={() => navigate('/jobs?sort=recommended&focus=skills')}>View all matches →</button>}
                    </div>
                    {matchLoading ? <div className="jsdEmpty">Finding your matches…</div>
                        : matchError ? <div className="jsdEmpty"><p>{matchError}</p><button onClick={() => setMatchRefresh(n => n + 1)}>Try again</button></div>
                        : !hasSkills ? <div className="jsdEmpty"><h3>Add your skills</h3><p>Complete your profile to get job recommendations.</p><button onClick={() => navigate('/myprofile')}>Edit profile</button></div>
                        : !matches.length ? <div className="jsdEmpty"><h3>No matching jobs yet</h3><p>New matches will appear when a job lists one of your skills.</p></div>
                        : <div className="jsdJobsGrid">{matches.slice(0, 6).map(job => <article className="jsdJobCard jsdMatchCard" key={job.job_id}>
                            <div className="jsdMatchBadge"><Sparkles size={15}/> {job.match_score}% skill match</div>
                            <h3 className="jsdJobTitle">{job.role_name || 'Job opportunity'}</h3>
                            <p className="jsdMatchCompany">{job.company_name || 'Company'}</p>
                            <div className="jsdJobInfo"><span><MapPin size={15}/> {job.location || 'Location not specified'}</span></div>
                            <div className="jsdMatchSkills">{(job.matched_skills || []).map(skill => <span key={skill}>{skill}</span>)}</div>
                            <button className="jsdViewAll" onClick={() => handleViewDetails(job)}>View details →</button>
                        </article>)}</div>}
                </section>

                {/* RECENT JOBS */}
                <section className="jsdRecentSection">
                    <div className="jsdSectionHeading">
                        <div>
                            <span className="jsdSectionLabel">
                                CAREER OPPORTUNITIES
                            </span>

                            <h2>Recent Jobs</h2>

                            <p>
                                Explore the latest opportunities available
                                for you.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="jsdViewAll"
                            onClick={() => navigate('/findjobs')}
                        >
                            View All Jobs →
                        </button>
                    </div>

                    {message && !selectedJob && (
                        <div className="jsdMessage">{message}</div>
                    )}

                    {loading ? (
                        <div className="jsdEmpty">
                            <BriefcaseBusiness size={38} />
                            <h3>Loading jobs...</h3>
                            <p>Please wait while we find opportunities.</p>
                        </div>
                    ) : fetchError ? (
                        <div className="jsdEmpty">
                            <BriefcaseBusiness size={38} />
                            <h3>Unable to load jobs</h3>
                            <p>{fetchError}</p>

                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : jobs.length === 0 ? (
                        <div className="jsdEmpty">
                            <BriefcaseBusiness size={38} />
                            <h3>No jobs available yet</h3>
                            <p>New opportunities will appear here.</p>

                            <button
                                type="button"
                                onClick={() => navigate('/findjobs')}
                            >
                                Browse Jobs
                            </button>
                        </div>
                    ) : (
                        <div className="jsdJobsGrid">
                            {jobs.map(job => {
                                const jobId = getJobId(job);
                                const title = job.role_name || job.title || 'Untitled Job';
                                const company = job.company_name || job.company || 'Company';

                                const applied = appliedJobs.includes(jobId);
                                const applying = applyingJobs.includes(jobId);
                                const saved = savedJobs.includes(jobId);

                                return (
                                    <article className="jsdJobCard" key={jobId}>
                                        <div className="jsdJobTop">
                                            <div className="jsdCompanyLogo">
                                                {job.company_logo ? (
                                                    <img
                                                        src={getLogoUrl(job.company_logo)}
                                                        alt={`${company} logo`}
                                                        onError={(event) => {
                                                            event.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                ) : (
                                                    <Building2 size={27} />
                                                )}
                                            </div>

                                            <div className="jsdJobCompany">
                                                <span>{company}</span>
                                                <small>Hiring Now</small>
                                            </div>

                                            <button
                                                type="button"
                                                className={`jsdSaveButton ${saved ? 'saved' : ''}`}
                                                onClick={() => handleToggleSave(job)}
                                                aria-label={saved ? 'Remove saved job' : 'Save job'}
                                                title={saved ? 'Remove from saved jobs' : 'Save job'}
                                            >
                                                <Star
                                                    size={21}
                                                    fill={saved ? 'currentColor' : 'none'}
                                                />
                                            </button>
                                        </div>

                                        <h3 className="jsdJobTitle">{title}</h3>

                                        <div className="jsdJobInfo">
                                            <span><MapPin size={15} />{job.location || 'Location not specified'}</span>
                                            <span><Clock size={15} />{job.job_type || 'Not specified'}</span>
                                            <span>  <Wallet size={15} /> {job.salary? `${job.salary} ${job.salary_type || ''}`: 'Salary not specified'} </span>
                                            <span> <CalendarDays size={15} /> {job.post_date  ? new Date(job.post_date).toLocaleDateString() : 'Recently posted'} </span>
                                        </div>

                                        <p className="jsdJobDescription">
                                            {job.overview ||
                                                job.description ||
                                                'Explore this opportunity and learn more about the role and its responsibilities.'}
                                        </p>
                                        <div className="jsdJobActions">
                                            <button
                                                type="button"
                                                className="jsdDetailsButton"
                                                onClick={() => handleViewDetails(job)}
                                            >
                                                <Eye size={16} />
                                                View Details
                                            </button>
                                            <button
                                                type="button"
                                                className={`jsdApplyButton ${applied ? 'applied' : ''}`}
                                                disabled={applied || applying}
                                                onClick={() => handleApply(job)}
                                            >
                                                {applied ? (
                                                    <>
                                                        <CheckCircle2 size={16} />
                                                        Applied
                                                    </>
                                                ) : applying ? (
                                                    'Applying...'
                                                ) : (
                                                    <>
                                                        <Send size={15} />
                                                        Apply Now
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </main>
            {selectedJob && (
                <div
                    className="jsdModalOverlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeDetails();
                        }
                    }}
                >
                    <section
                        className="jsdDetailsModal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="jsdModalTitle"
                    >
                        <button
                            type="button"
                            className="jsdModalClose"
                            onClick={closeDetails}
                            aria-label="Close job details"
                        >
                            <X size={22} />
                        </button>
                        <div className="jsdModalHeader">
                            <div className="jsdCompanyLogo jsdModalLogo">
                                {selectedJob.company_logo ? (
                                    <img
                                        src={getLogoUrl(selectedJob.company_logo)}
                                        alt="Company logo"
                                    />
                                ) : (
                                    <Building2 size={30} />
                                )}
                            </div>
                            <div>
                                <span className="jsdModalCompany">
                                    {selectedJob.company_name || selectedJob.company || 'Company'}
                                </span>
                                <h2 id="jsdModalTitle">
                                    {selectedJob.role_name || selectedJob.title || 'Untitled Job'}
                                </h2>
                            </div>
                        </div>
                        <div className="jsdModalMeta">
                            <span><MapPin size={16} /> {selectedJob.location || 'Location not specified'}</span>
                            <span><Clock size={16} /> {selectedJob.job_type || 'Not specified'}</span>
                            <span><Wallet size={16} /> {selectedJob.salary ? `${selectedJob.salary} ${selectedJob.salary_type || ''}` : 'Salary not specified'}</span>
                        </div>
                        <div className="jsdModalBody">
                            <div className="jsdModalSection">
                                <h3>About the Job</h3>
                                <p>
                                    {selectedJob.overview ||
                                        selectedJob.description ||
                                        'No job overview has been provided.'}
                                </p>
                            </div>
                            <div className="jsdModalSection">
                                <h3>Responsibilities</h3>
                                {renderList(selectedJob.responsibilities)}
                            </div>
                            <div className="jsdModalSection">
                                <h3>Required Skills / Tech Stack</h3>
                                {renderList(selectedJob.tech_stack)}
                            </div>
                            <div className="jsdModalSection">
                                <h3>Job Criteria</h3>
                                {renderList(selectedJob.job_criteria)}
                            </div>

                            <div className="jsdModalSection">
                                <h3>Education</h3>
                                {renderList(selectedJob.education)}
                            </div>
                            {selectedJob.experience && (
                                <div className="jsdModalSection">
                                    <h3>Experience</h3>
                                    <p>{selectedJob.experience}</p>
                                </div>
                            )}
                        </div>

                        {message && (
                            <div className="jsdMessage jsdModalMessage">
                                {message}
                            </div>
                        )}

                        <div className="jsdModalActions">
                            <button
                                type="button"
                                className={`jsdApplyButton ${
                                    appliedJobs.includes(getJobId(selectedJob)) ? 'applied' : ''
                                }`}
                                disabled={
                                    appliedJobs.includes(getJobId(selectedJob)) ||
                                    applyingJobs.includes(getJobId(selectedJob))
                                }
                                onClick={() => handleApply(selectedJob)}
                            >
                                {appliedJobs.includes(getJobId(selectedJob)) ? (
                                    <>
                                        <CheckCircle2 size={17} />
                                        Already Applied
                                    </>
                                ) : applyingJobs.includes(getJobId(selectedJob)) ? (
                                    'Applying...'
                                ) : (
                                    <>
                                        <Send size={16} />
                                        Apply Now
                                    </>
                                )}
                            </button>
                            <button
                                type="button"
                                className="jsdModalSaveButton"
                                onClick={() => handleToggleSave(selectedJob)}
                            >
                                <Star
                                    size={17}
                                    fill={savedJobs.includes(getJobId(selectedJob)) ? 'currentColor' : 'none'}
                                />
                                {savedJobs.includes(getJobId(selectedJob)) ? 'Saved' : 'Save Job'}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}
