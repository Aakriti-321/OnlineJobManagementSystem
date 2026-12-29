
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    Search,
    MapPin,
    Briefcase,
    Banknote,
    CalendarDays,
    Building2,
    SlidersHorizontal,
    ArrowUpDown,
    X,
    FileText,
    GraduationCap,
    CheckCircle,
    Clock,
    Users
} from 'lucide-react';

import JobseekerNavbar from './JobseekerNavbar.jsx';
import './FindJob.css';

const SERVER = 'http://localhost:5000';
const JOBS_API = `${SERVER}/api/jobs`;

/* -----------------------------
   HELPER FUNCTIONS
----------------------------- */

const getLogoUrl = (logo) => {
    if (!logo) return '';
    if (logo.startsWith('http')) return logo;
    if (logo.startsWith('/')) return `${SERVER}${logo}`;
    if (logo.startsWith('uploads/')) return `${SERVER}/${logo}`;

    return `${SERVER}/uploads/company-logos/${logo}`;
};

const formatDate = (date) => {
    if (!date) return 'No deadline';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return 'No deadline';

    return parsedDate.toLocaleDateString();
};

const isJobAvailable = (job) => {
    if (job.status !== 'active') return false;
    if (!job.deadline) return true;

    return new Date(job.deadline).getTime() >= Date.now();
};

const displayList = (value) => {
    if (Array.isArray(value)) return value.filter(Boolean);

    if (typeof value === 'string' && value.trim()) {
        return value
            .split('\n')
            .map(item => item.trim())
            .filter(Boolean);
    }

    return [];
};

const getSalary = (job) => Number(job.salary) || 0;

/* Map category IDs to actual category names */
const getJobCategory = (job) => {
    const categoryMap = {
        1: 'IT',
        2: 'Marketing',
        3: 'Finance',
        4: 'Design',
        5: 'Management'
    };

    return (
        job.category_name ||
        job.category ||
        job.category_title ||
        categoryMap[job.category_id] ||
        'Other'
    );
};

/* -----------------------------
   MERGE SORT ALGORITHM
----------------------------- */

const merge = (left, right, compare) => {
    const result = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
        if (compare(left[i], right[j]) <= 0) {
            result.push(left[i++]);
        } else {
            result.push(right[j++]);
        }
    }

    return result.concat(left.slice(i), right.slice(j));
};

const mergeSort = (items, compare) => {
    if (items.length <= 1) return items;

    const middle = Math.floor(items.length / 2);

    const left = mergeSort(items.slice(0, middle), compare);
    const right = mergeSort(items.slice(middle), compare);

    return merge(left, right, compare);
};

/* -----------------------------
   SORTING OPTIONS
----------------------------- */

const sortComparators = {
    newest: (a, b) =>
        new Date(b.post_date || b.created_at || 0) -
        new Date(a.post_date || a.created_at || 0),

    oldest: (a, b) =>
        new Date(a.post_date || a.created_at || 0) -
        new Date(b.post_date || b.created_at || 0),

    salaryHigh: (a, b) => getSalary(b) - getSalary(a),

    salaryLow: (a, b) => getSalary(a) - getSalary(b),

    company: (a, b) =>
        (a.company_name || '').localeCompare(b.company_name || '')
};

/* -----------------------------
   SALARY FILTER OPTIONS
----------------------------- */

const salaryRanges = [
    { label: 'Below Rs. 15,000', min: 0, max: 15000 },
    { label: 'Rs. 15,000 – 30,000', min: 15000, max: 30000 },
    { label: 'Rs. 30,000 – 50,000', min: 30000, max: 50000 },
    { label: 'Above Rs. 50,000', min: 50000, max: Infinity }
];

/* =================================
   FIND JOB COMPONENT
================================= */

export default function FindJob({ user, onNavigate, onLogout }) {
    const navigate = useNavigate();

    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    /* Search and sorting */
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('newest');

    /* Only one selection per filter group */
    const [selectedJobTypes, setSelectedJobTypes] = useState('');
    const [selectedSalaryRanges, setSelectedSalaryRanges] = useState(null);
    const [selectedCategories, setSelectedCategories] = useState('');

    /* Job details popup */
    const [selectedJob, setSelectedJob] = useState(null);

    /* Application state */
    const [applying, setApplying] = useState(false);
    const [applyMessage, setApplyMessage] = useState('');
    const [applyError, setApplyError] = useState('');

    /* Get logged-in user */
    const currentUser = useMemo(() => {
        if (user) return user;

        try {
            return JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            return null;
        }
    }, [user]);

    /* -----------------------------
       FETCH JOBS FROM BACKEND
    ----------------------------- */

    useEffect(() => {
        const fetchJobs = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await fetch(JOBS_API);
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Unable to load jobs.');
                }

                const receivedJobs = Array.isArray(data.jobs)
                    ? data.jobs
                    : Array.isArray(data)
                        ? data
                        : [];

                setJobs(receivedJobs);
            } catch (err) {
                setError(err.message || 'Something went wrong.');
            } finally {
                setLoading(false);
            }
        };

        fetchJobs();
    }, []);

    /* -----------------------------
       CLOSE POPUP WITH ESCAPE
    ----------------------------- */

    useEffect(() => {
        if (!selectedJob) return;

        const handleEscape = (event) => {
            if (event.key === 'Escape' && !applying) {
                setSelectedJob(null);
                setApplyError('');
                setApplyMessage('');
            }
        };

        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [selectedJob, applying]);

    /* -----------------------------
       FILTER OPTIONS FROM JOB DATA
    ----------------------------- */

    const jobTypes = useMemo(() => {
        return [
            ...new Set(
                jobs.map(job => job.job_type).filter(Boolean)
            )
        ];
    }, [jobs]);

    const categories = useMemo(() => {
        return [
            ...new Set(jobs.map(getJobCategory))
        ];
    }, [jobs]);

    /* -----------------------------
       SINGLE-SELECTION FILTER HANDLER
    ----------------------------- */

    const toggleFilter = (value, setSelected) => {
        setSelected(previous => previous === value
            ? (typeof previous === 'number' ? null : '')
            : value
        );
    };

    /* -----------------------------
       CLEAR ALL FILTERS
    ----------------------------- */

    const clearFilters = () => {
        setSearch('');
        setSelectedJobTypes('');
        setSelectedSalaryRanges(null);
        setSelectedCategories('');
        setSortBy('newest');
    };

    /* -----------------------------
       SEARCH + FILTER + MERGE SORT
    ----------------------------- */

    const filteredJobs = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        const filtered = jobs.filter((job) => {
            if (!isJobAvailable(job)) return false;

            const searchableText = [
                job.role_name,
                job.company_name,
                job.location,
                job.job_type,
                job.overview,
                getJobCategory(job),
                ...displayList(job.tech_stack)
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            const matchesSearch =
                !keyword || searchableText.includes(keyword);

            const matchesJobType =
                !selectedJobTypes ||
                selectedJobTypes === job.job_type;

            const matchesCategory =
                !selectedCategories ||
                selectedCategories === getJobCategory(job);

            const salary = getSalary(job);

            const matchesSalary =
                selectedSalaryRanges === null ||
                (
                    job.salary !== null &&
                    job.salary !== undefined &&
                    job.salary !== '' &&
                    salary >= salaryRanges[selectedSalaryRanges].min &&
                    salary < salaryRanges[selectedSalaryRanges].max
                );

            return (
                matchesSearch &&
                matchesJobType &&
                matchesCategory &&
                matchesSalary
            );
        });

        return mergeSort(
            filtered,
            sortComparators[sortBy] || sortComparators.newest
        );
    }, [
        jobs,
        search,
        selectedJobTypes,
        selectedSalaryRanges,
        selectedCategories,
        sortBy
    ]);

    /* -----------------------------
       OPEN AND CLOSE JOB DETAILS
    ----------------------------- */

    const openJobDetails = (job) => {
        setSelectedJob(job);
        setApplyError('');
        setApplyMessage('');
    };

    const closeJobDetails = () => {
        if (applying) return;

        setSelectedJob(null);
        setApplyError('');
        setApplyMessage('');
    };

    /* -----------------------------
       APPLY FOR JOB
    ----------------------------- */

    const handleApply = async () => {
        if (!selectedJob) return;

        const token = localStorage.getItem('token');

        if (!token) {
            navigate('/login');
            return;
        }

        try {
            setApplying(true);
            setApplyError('');
            setApplyMessage('');

            const response = await fetch(
                `${SERVER}/api/application/apply/${selectedJob.job_id}`,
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
                    data.message || 'Unable to submit your application.'
                );
            }

            setApplyMessage(
                data.message || 'Your application was submitted successfully!'
            );
        } catch (err) {
            setApplyError(err.message || 'Something went wrong.');
        } finally {
            setApplying(false);
        }
    };

    /* -----------------------------
       SELECTED JOB INFORMATION
    ----------------------------- */

    const companyName = selectedJob?.company_name || 'Company';

    const logoUrl = selectedJob
        ? getLogoUrl(selectedJob.company_logo)
        : '';

    /* =================================
       PAGE JSX
    ================================= */

    return (
        <>
            <JobseekerNavbar
                active="browseJobs"
                user={currentUser}
                onNavigate={onNavigate}
                onLogout={onLogout}
            />

            <main className="findJobsPage">

                {/* PAGE HERO */}
                <section className="findJobsHero">
                    <div>
                        <span className="findJobsEyebrow">
                            CAREER OPPORTUNITIES
                        </span>

                        <h1>Find Your Next Opportunity</h1>

                        <p>
                            Explore opportunities, discover companies and
                            take the next step in your career.
                        </p>
                    </div>

                    <div className="findJobsHeroIcon">
                        <Briefcase size={48} />
                    </div>
                </section>

                {/* JOB CONTENT */}
                <section className="findJobsContent">

                    <div className="findJobsHeading">
                        <div>
                            <h2>Explore Jobs</h2>
                            <p>
                                Find opportunities that match your skills
                                and interests.
                            </p>
                        </div>

                        <span className="findJobsCount">
                            {filteredJobs.length} Jobs Available
                        </span>
                    </div>

                    {/* SEARCH BAR */}
                    <div className="findJobsSearchBar">
                        <Search size={20} />

                        <input
                            type="text"
                            placeholder="Search job title, company or skills..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                aria-label="Clear search"
                            >
                                <X size={18} />
                            </button>
                        )}
                    </div>

                    {/* SIDEBAR AND RESULTS */}
                    <div className="findJobsLayout">

                        {/* LEFT FILTER SIDEBAR */}
                        <aside className="findJobsSidebar">

                            <div className="findJobsSidebarHeader">
                                <h3>
                                    <SlidersHorizontal size={18} />
                                    Filters
                                </h3>

                                <button
                                    type="button"
                                    onClick={clearFilters}
                                >
                                    Clear All
                                </button>
                            </div>

                            {/* JOB TYPE */}
                            <div className="findJobsFilterGroup">
                                <h4>Job Type</h4>

                                {jobTypes.length > 0 ? (
                                    jobTypes.map(type => (
                                        <label
                                            className="findJobsCheckbox"
                                            key={type}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedJobTypes === type}
                                                onChange={() =>
                                                    toggleFilter(
                                                        type,
                                                        setSelectedJobTypes
                                                    )
                                                }
                                            />

                                            <span>{type}</span>
                                        </label>
                                    ))
                                ) : (
                                    <p className="findJobsNoOptions">
                                        No job types available.
                                    </p>
                                )}
                            </div>

                            {/* SALARY */}
                            <div className="findJobsFilterGroup">
                                <h4>Salary Range</h4>

                                {salaryRanges.map((range, index) => (
                                    <label
                                        className="findJobsCheckbox"
                                        key={range.label}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedSalaryRanges === index}
                                            onChange={() =>
                                                toggleFilter(
                                                    index,
                                                    setSelectedSalaryRanges
                                                )
                                            }
                                        />

                                        <span>{range.label}</span>
                                    </label>
                                ))}
                            </div>

                            {/* CATEGORY */}
                            <div className="findJobsFilterGroup">
                                <h4>Category / Sector</h4>

                                {categories.length > 0 ? (
                                    categories.map(category => (
                                        <label
                                            className="findJobsCheckbox"
                                            key={category}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedCategories === category}
                                                onChange={() =>
                                                    toggleFilter(
                                                        category,
                                                        setSelectedCategories
                                                    )
                                                }
                                            />

                                            <span>{category}</span>
                                        </label>
                                    ))
                                ) : (
                                    <p className="findJobsNoOptions">
                                        No categories available.
                                    </p>
                                )}
                            </div>

                        </aside>

                        {/* RIGHT JOB RESULTS */}
                        <div className="findJobsResults">

                            <div className="findJobsResultsToolbar">
                                <div>
                                    <h3>Available Opportunities</h3>
                                    <p>
                                        Showing {filteredJobs.length} jobs
                                    </p>
                                </div>

                                <div className="findJobsSort">
                                    <ArrowUpDown size={17} />

                                    <select
                                        value={sortBy}
                                        onChange={(e) => setSortBy(e.target.value)}
                                    >
                                        <option value="newest">Newest First</option>
                                        <option value="oldest">Oldest First</option>
                                        <option value="salaryHigh">
                                            Salary: High to Low
                                        </option>
                                        <option value="salaryLow">
                                            Salary: Low to High
                                        </option>
                                        <option value="company">
                                            Company Name
                                        </option>
                                    </select>
                                </div>
                            </div>

                            {loading && (
                                <div className="findJobsMessage">
                                    Loading available jobs...
                                </div>
                            )}

                            {!loading && error && (
                                <div className="findJobsError">
                                    <h3>Unable to load jobs</h3>
                                    <p>{error}</p>

                                    <button
                                        type="button"
                                        onClick={() => window.location.reload()}
                                    >
                                        Try Again
                                    </button>
                                </div>
                            )}

                            {!loading && !error && filteredJobs.length === 0 && (
                                <div className="findJobsEmpty">
                                    <Briefcase size={35} />

                                    <h3>No jobs found</h3>

                                    <p>
                                        Try changing your search or filters.
                                    </p>

                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                    >
                                        Clear Filters
                                    </button>
                                </div>
                            )}

                            {/* JOB CARDS */}
                            {!loading && !error && filteredJobs.length > 0 && (
                                <div className="findJobsGrid">
                                    {filteredJobs.map(job => {
                                        const company =
                                            job.company_name || 'Company';

                                        const logo =
                                            getLogoUrl(job.company_logo);

                                        return (
                                            <article
                                                className="findJobCard"
                                                key={job.job_id}
                                            >
                                                <div className="findJobCardTop">
                                                    <div className="findJobCompanyLogo">
                                                        {logo ? (
                                                            <img
                                                                src={logo}
                                                                alt={`${company} logo`}
                                                                onError={(e) => {
                                                                    e.currentTarget.style.display = 'none';
                                                                }}
                                                            />
                                                        ) : (
                                                            <Building2 size={29} />
                                                        )}
                                                    </div>

                                                    <div className="findJobBadges">
                                                        <span className="findJobType">
                                                            {job.job_type || 'Job'}
                                                        </span>

                                                        <span className="findJobCategory">
                                                            {getJobCategory(job)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="findJobCardCompany">
                                                    {company}
                                                </div>

                                                <h3>
                                                    {job.role_name || 'Untitled Job'}
                                                </h3>

                                                <div className="findJobMeta">
                                                    <span>
                                                        <MapPin size={16} />
                                                        {job.location || 'Not specified'}
                                                    </span>

                                                    <span>
                                                        <Banknote size={16} />
                                                        {job.salary
                                                            ? `Rs. ${Number(job.salary).toLocaleString()} ${job.salary_type || ''}`
                                                            : 'Salary not specified'}
                                                    </span>

                                                    <span>
                                                        <CalendarDays size={16} />
                                                        {formatDate(job.deadline)}
                                                    </span>
                                                </div>

                                                <p className="findJobDescription">
                                                    {job.overview ||
                                                        'Explore this opportunity and learn more about the role.'}
                                                </p>

                                                {displayList(job.tech_stack).length > 0 && (
                                                    <div className="findJobSkills">
                                                        {displayList(job.tech_stack)
                                                            .slice(0, 4)
                                                            .map((skill, index) => (
                                                                <span key={`${skill}-${index}`}>
                                                                    {skill}
                                                                </span>
                                                            ))}
                                                    </div>
                                                )}

                                                <button
                                                    type="button"
                                                    className="findJobDetailsButton"
                                                    onClick={() => openJobDetails(job)}
                                                >
                                                    View Details
                                                </button>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            {/* JOB DETAILS POPUP */}
            {selectedJob && (
                <div
                    className="jobDetailsOverlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            closeJobDetails();
                        }
                    }}
                >
                    <section
                        className="jobDetailsModal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="jobDetailsTitle"
                    >
                        {/* MODAL HEADER */}
                        <div className="jobDetailsModalHeader">
                            <div className="jobDetailsCompanyLogo">
                                {logoUrl ? (
                                    <img
                                        src={logoUrl}
                                        alt={`${companyName} logo`}
                                        onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                        }}
                                    />
                                ) : (
                                    <Building2 size={34} />
                                )}
                            </div>

                            <div className="jobDetailsCompany">
                                <span>{companyName}</span>
                                <small>Job Opportunity</small>
                            </div>

                            <button
                                type="button"
                                className="jobDetailsClose"
                                onClick={closeJobDetails}
                                aria-label="Close job details"
                                disabled={applying}
                            >
                                <X size={23} />
                            </button>
                        </div>

                        {/* MODAL BODY */}
                        <div className="jobDetailsModalBody">

                            <div className="jobDetailsTitleRow">
                                <div>
                                    <span className="jobDetailsEyebrow">
                                        AVAILABLE POSITION
                                    </span>

                                    <h2 id="jobDetailsTitle">
                                        {selectedJob.role_name}
                                    </h2>
                                </div>

                                <span className="jobDetailsType">
                                    {selectedJob.job_type || 'Job'}
                                </span>
                            </div>

                            {/* JOB INFORMATION */}
                            <div className="jobDetailsInfoGrid">
                                <div>
                                    <MapPin size={19} />
                                    <span>
                                        <small>Location</small>
                                        <strong>
                                            {selectedJob.location || 'Not specified'}
                                        </strong>
                                    </span>
                                </div>

                                <div>
                                    <Banknote size={19} />
                                    <span>
                                        <small>Salary</small>
                                        <strong>
                                            {selectedJob.salary
                                                ? `Rs. ${Number(selectedJob.salary).toLocaleString()} ${selectedJob.salary_type || ''}`
                                                : 'Not specified'}
                                        </strong>
                                    </span>
                                </div>

                                <div>
                                    <CalendarDays size={19} />
                                    <span>
                                        <small>Deadline</small>
                                        <strong>
                                            {formatDate(selectedJob.deadline)}
                                        </strong>
                                    </span>
                                </div>

                                <div>
                                    <Users size={19} />
                                    <span>
                                        <small>Openings</small>
                                        <strong>
                                            {selectedJob.openings || 'Not specified'}
                                        </strong>
                                    </span>
                                </div>

                                <div>
                                    <Clock size={19} />
                                    <span>
                                        <small>Experience</small>
                                        <strong>
                                            {selectedJob.experience || 'Not specified'}
                                        </strong>
                                    </span>
                                </div>

                                <div>
                                    <Briefcase size={19} />
                                    <span>
                                        <small>Job Type</small>
                                        <strong>
                                            {selectedJob.job_type || 'Not specified'}
                                        </strong>
                                    </span>
                                </div>
                            </div>

                            {/* ABOUT */}
                            <div className="jobDetailsSection">
                                <h3>
                                    <FileText size={19} />
                                    About the Job
                                </h3>

                                <p>
                                    {selectedJob.overview ||
                                        'No job description has been provided.'}
                                </p>
                            </div>

                            {/* RESPONSIBILITIES */}
                            <div className="jobDetailsSection">
                                <h3>
                                    <CheckCircle size={19} />
                                    Responsibilities
                                </h3>

                                {displayList(selectedJob.responsibilities).length ? (
                                    <ul>
                                        {displayList(selectedJob.responsibilities).map(
                                            (item, index) => (
                                                <li key={index}>{item}</li>
                                            )
                                        )}
                                    </ul>
                                ) : (
                                    <p>Not specified.</p>
                                )}
                            </div>

                            {/* SKILLS */}
                            <div className="jobDetailsSection">
                                <h3>
                                    <CheckCircle size={19} />
                                    Required Skills
                                </h3>

                                {displayList(selectedJob.tech_stack).length ? (
                                    <div className="jobDetailsSkills">
                                        {displayList(selectedJob.tech_stack).map(
                                            (item, index) => (
                                                <span key={index}>{item}</span>
                                            )
                                        )}
                                    </div>
                                ) : (
                                    <p>Not specified.</p>
                                )}
                            </div>

                            {/* REQUIREMENTS */}
                            <div className="jobDetailsSection">
                                <h3>
                                    <FileText size={19} />
                                    Job Requirements
                                </h3>

                                {displayList(selectedJob.job_criteria).length ? (
                                    <ul>
                                        {displayList(selectedJob.job_criteria).map(
                                            (item, index) => (
                                                <li key={index}>{item}</li>
                                            )
                                        )}
                                    </ul>
                                ) : (
                                    <p>Not specified.</p>
                                )}
                            </div>

                            {/* EDUCATION */}
                            <div className="jobDetailsSection">
                                <h3>
                                    <GraduationCap size={19} />
                                    Education
                                </h3>

                                {displayList(selectedJob.education).length ? (
                                    <ul>
                                        {displayList(selectedJob.education).map(
                                            (item, index) => (
                                                <li key={index}>{item}</li>
                                            )
                                        )}
                                    </ul>
                                ) : (
                                    <p>Not specified.</p>
                                )}
                            </div>
                        </div>

                        {/* MODAL FOOTER */}
                        <div className="jobDetailsModalFooter">
                            <div className="jobDetailsApplyMessage">
                                {applyError && (
                                    <span className="jobApplyError">
                                        {applyError}
                                    </span>
                                )}

                                {applyMessage && (
                                    <span className="jobApplySuccess">
                                        {applyMessage}
                                    </span>
                                )}
                            </div>

                            <button
                                type="button"
                                className="jobDetailsApplyButton"
                                onClick={handleApply}
                                disabled={applying || Boolean(applyMessage)}
                            >
                                {applying
                                    ? 'Submitting...'
                                    : applyMessage
                                        ? 'Application Submitted'
                                        : 'Apply Now'}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}
