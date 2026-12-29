
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Search, MapPin, Banknote, CalendarDays, Building2,
    SlidersHorizontal, ArrowUpDown, X, FileText,
    GraduationCap, CheckCircle, Clock, Users, Briefcase
} from 'lucide-react';
import { toast } from 'react-toastify';

import Navbar from './Navbar.jsx';
import './JobsPage.css';

const SERVER = 'http://localhost:5000';
const JOBS_API = `${SERVER}/api/jobs`;

const getLogoUrl = (logo) => {
    if (!logo) return '';
    if (logo.startsWith('http')) return logo;
    if (logo.startsWith('/')) return `${SERVER}${logo}`;
    if (logo.startsWith('uploads/')) return `${SERVER}/${logo}`;
    return `${SERVER}/uploads/company-logos/${logo}`;
};

const formatDate = (date) => {
    if (!date) return 'No deadline';
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
        ? 'No deadline'
        : parsed.toLocaleDateString();
};

const displayList = (value) => {
    if (Array.isArray(value)) return value.filter(Boolean);

    if (typeof value === 'string' && value.trim()) {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed.filter(Boolean);
        } catch {
            // Use newline/comma-separated text below.
        }

        return value.split(/\n|,/).map(item => item.trim()).filter(Boolean);
    }

    return [];
};

const getSalary = job => Number(job.salary) || 0;

const getCategory = job => {
    const categories = {
        1: 'IT',
        2: 'Marketing',
        3: 'Finance',
        4: 'Design',
        5: 'Management'
    };

    return job.category_name ||
        job.category ||
        job.category_title ||
        categories[job.category_id] ||
        'Other';
};

const salaryRanges = [
    { label: 'Below Rs. 15,000', min: 0, max: 15000 },
    { label: 'Rs. 15,000 – 30,000', min: 15000, max: 30000 },
    { label: 'Rs. 30,000 – 50,000', min: 30000, max: 50000 },
    { label: 'Above Rs. 50,000', min: 50000, max: Infinity }
];

// Merge Sort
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

    return merge(
        mergeSort(items.slice(0, middle), compare),
        mergeSort(items.slice(middle), compare),
        compare
    );
};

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

export default function JobsPage() {
    const navigate = useNavigate();
const location = useLocation();

useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearch(params.get('q') || '');
}, [location.search]);
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('newest');
    const [selectedType, setSelectedType] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedSalary, setSelectedSalary] = useState(null);

    const [selectedJob, setSelectedJob] = useState(null);
    const [applying, setApplying] = useState(false);

    const currentUser = useMemo(() => {
        try {
            return localStorage.getItem('token')
                ? JSON.parse(localStorage.getItem('user') || 'null')
                : null;
        } catch {
            return null;
        }
    }, []);

    // Fetch public jobs without requiring login
    const fetchJobs = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await fetch(JOBS_API);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to load jobs.');
            }

            setJobs(
                Array.isArray(data.jobs)
                    ? data.jobs
                    : Array.isArray(data)
                        ? data
                        : []
            );
        } catch (err) {
            setError(err.message || 'Unable to load jobs.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchJobs();
    }, []);

    // Close details popup using Escape
    useEffect(() => {
        if (!selectedJob) return;

        const handleEscape = event => {
            if (event.key === 'Escape' && !applying) {
                setSelectedJob(null);
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [selectedJob, applying]);

    const jobTypes = useMemo(
        () => [...new Set(jobs.map(job => job.job_type).filter(Boolean))],
        [jobs]
    );

    const categories = useMemo(
        () => [...new Set(jobs.map(getCategory))],
        [jobs]
    );

    const clearFilters = () => {
        setSearch('');
        setSelectedType('');
        setSelectedCategory('');
        setSelectedSalary(null);
        setSortBy('newest');
    };

    const filteredJobs = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        const filtered = jobs.filter(job => {
            if (job.status !== 'active') return false;
            if (job.approval_status && job.approval_status !== 'approved') return false;

            if (job.deadline) {
                const deadline = new Date(job.deadline);
                if (!Number.isNaN(deadline.getTime()) &&
                    deadline.getTime() < new Date().setHours(0, 0, 0, 0)) {
                    return false;
                }
            }

            const searchable = [
                job.role_name,
                job.company_name,
                job.location,
                job.job_type,
                job.overview,
                getCategory(job),
                ...displayList(job.tech_stack)
            ].filter(Boolean).join(' ').toLowerCase();

            const matchesSearch = !keyword || searchable.includes(keyword);
            const matchesType = !selectedType || job.job_type === selectedType;
            const matchesCategory = !selectedCategory ||
                getCategory(job) === selectedCategory;

            const salary = getSalary(job);

            const matchesSalary = selectedSalary === null ||
                (
                    job.salary !== null &&
                    job.salary !== undefined &&
                    job.salary !== '' &&
                    salary >= salaryRanges[selectedSalary].min &&
                    salary < salaryRanges[selectedSalary].max
                );

            return matchesSearch && matchesType &&
                matchesCategory && matchesSalary;
        });

        return mergeSort(
            filtered,
            sortComparators[sortBy] || sortComparators.newest
        );
    }, [jobs, search, selectedType, selectedCategory, selectedSalary, sortBy]);

    // Login is required only when Apply Now is clicked
    const handleApply = async () => {
        if (!selectedJob) return;

        const token = localStorage.getItem('token');

        if (!token) {
            toast.info('Please login to apply for this job.');
            navigate('/login');
            return;
        }

        let user = currentUser;

        try {
            user = JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            user = null;
        }

        if (user?.role !== 'user') {
            toast.warning('Only jobseekers can apply for jobs.');
            return;
        }

        try {
            setApplying(true);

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
                throw new Error(data.message || 'Unable to submit application.');
            }

            toast.success(data.message || 'Application submitted successfully!');
            setSelectedJob(null);
        } catch (err) {
            toast.error(err.message || 'Something went wrong.');
        } finally {
            setApplying(false);
        }
    };

    const closeDetails = () => {
        if (!applying) setSelectedJob(null);
    };

    const companyName = selectedJob?.company_name || 'Company';
    const selectedLogo = getLogoUrl(selectedJob?.company_logo);

    return (
        <>
            {/* PUBLIC NAVBAR */}
            <Navbar />

            <main className="publicJobsPage">
                <section className="publicJobsHero">
                    <div>
                        <span className="publicJobsEyebrow">
                            CAREER OPPORTUNITIES
                        </span>
                        <h1>Find Your Next Opportunity</h1>
                        <p>
                            Explore job opportunities and discover a career
                            that matches your skills and interests.
                        </p>
                    </div>
                </section>

                <section className="publicJobsContent">
                    <div className="publicJobsHeading">
                        <div>
                            <h2>Explore Jobs</h2>
                            <p>Discover opportunities from different companies.</p>
                        </div>
                        <span>{filteredJobs.length} Jobs Available</span>
                    </div>

                    {/* SEARCH */}
                    <div className="publicJobsSearch">
                        <Search size={20} />
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search job title, company, location or skills..."
                        />
                        {search && (
                            <button onClick={() => setSearch('')}>
                                <X size={18} />
                            </button>
                        )}
                    </div>

                    <div className="publicJobsLayout">
                        {/* FILTERS */}
                        <aside className="publicJobsSidebar">
                            <div className="publicJobsFilterHeader">
                                <h3>
                                    <SlidersHorizontal size={18} />
                                    Filters
                                </h3>
                                <button onClick={clearFilters}>Clear All</button>
                            </div>

                            <div className="publicJobsFilterGroup">
                                <h4>Job Type</h4>
                                {jobTypes.map(type => (
                                    <label key={type}>
                                        <input
                                            type="checkbox"
                                            checked={selectedType === type}
                                            onChange={() => setSelectedType(
                                                selectedType === type ? '' : type
                                            )}
                                        />
                                        {type}
                                    </label>
                                ))}
                                {!jobTypes.length && <p>No options available.</p>}
                            </div>

                            <div className="publicJobsFilterGroup">
                                <h4>Salary Range</h4>
                                {salaryRanges.map((range, index) => (
                                    <label key={range.label}>
                                        <input
                                            type="checkbox"
                                            checked={selectedSalary === index}
                                            onChange={() => setSelectedSalary(
                                                selectedSalary === index ? null : index
                                            )}
                                        />
                                        {range.label}
                                    </label>
                                ))}
                            </div>

                            <div className="publicJobsFilterGroup">
                                <h4>Category / Sector</h4>
                                {categories.map(category => (
                                    <label key={category}>
                                        <input
                                            type="checkbox"
                                            checked={selectedCategory === category}
                                            onChange={() => setSelectedCategory(
                                                selectedCategory === category ? '' : category
                                            )}
                                        />
                                        {category}
                                    </label>
                                ))}
                            </div>
                        </aside>

                        {/* JOB RESULTS */}
                        <section className="publicJobsResults">
                            <div className="publicJobsToolbar">
                                <div>
                                    <h3>Available Opportunities</h3>
                                    <p>Showing {filteredJobs.length} jobs</p>
                                </div>

                                <div className="publicJobsSort">
                                    <ArrowUpDown size={17} />
                                    <select
                                        value={sortBy}
                                        onChange={e => setSortBy(e.target.value)}
                                    >
                                        <option value="newest">Newest First</option>
                                        <option value="oldest">Oldest First</option>
                                        <option value="salaryHigh">Salary: High to Low</option>
                                        <option value="salaryLow">Salary: Low to High</option>
                                        <option value="company">Company Name</option>
                                    </select>
                                </div>
                            </div>

                            {loading && (
                                <div className="publicJobsMessage">
                                    Loading available jobs...
                                </div>
                            )}

                            {!loading && error && (
                                <div className="publicJobsEmpty">
                                    <h3>Unable to load jobs</h3>
                                    <p>{error}</p>
                                    <button onClick={fetchJobs}>Try Again</button>
                                </div>
                            )}

                            {!loading && !error && filteredJobs.length === 0 && (
                                <div className="publicJobsEmpty">
                                    <Briefcase size={36} />
                                    <h3>No jobs found</h3>
                                    <p>Try changing your search or filters.</p>
                                    <button onClick={clearFilters}>Clear Filters</button>
                                </div>
                            )}

                            {!loading && !error && filteredJobs.length > 0 && (
                                <div className="publicJobsGrid">
                                    {filteredJobs.map(job => {
                                        const logo = getLogoUrl(job.company_logo);
                                        const company = job.company_name || 'Company';

                                        return (
                                            <article className="publicJobCard" key={job.job_id}>
                                                <div className="publicJobCardTop">
                                                    <div className="publicJobLogo">
                                                        {logo ? (
                                                            <img
                                                                src={logo}
                                                                alt={`${company} logo`}
                                                                onError={e => {
                                                                    e.currentTarget.style.display = 'none';
                                                                }}
                                                            />
                                                        ) : (
                                                            <Building2 size={28} />
                                                        )}
                                                    </div>
                                                    <span className="publicJobType">
                                                        {job.job_type || 'Job'}
                                                    </span>
                                                </div>

                                                <span className="publicJobCompany">{company}</span>
                                                <h3>{job.role_name || 'Untitled Job'}</h3>

                                                <div className="publicJobMeta">
                                                    <span>
                                                        <MapPin size={15} />
                                                        {job.location || 'Not specified'}
                                                    </span>
                                                    <span>
                                                        <Banknote size={15} />
                                                        {job.salary
                                                            ? `Rs. ${Number(job.salary).toLocaleString()} ${job.salary_type || ''}`
                                                            : 'Salary not specified'}
                                                    </span>
                                                    <span>
                                                        <CalendarDays size={15} />
                                                        {formatDate(job.deadline)}
                                                    </span>
                                                </div>

                                                <p className="publicJobDescription">
                                                    {job.overview ||
                                                        'Explore this opportunity and learn more about the role.'}
                                                </p>

                                                <div className="publicJobSkills">
                                                    {displayList(job.tech_stack).slice(0, 4).map(
                                                        (skill, index) => (
                                                            <span key={`${skill}-${index}`}>{skill}</span>
                                                        )
                                                    )}
                                                </div>

                                                <button
                                                    className="publicJobDetailsButton"
                                                    onClick={() => setSelectedJob(job)}
                                                >
                                                    View Details
                                                </button>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </div>
                </section>
            </main>

            {/* JOB DETAILS POPUP */}
            {selectedJob && (
                <div
                    className="publicJobOverlay"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget) closeDetails();
                    }}
                >
                    <section className="publicJobModal" role="dialog" aria-modal="true">
                        <header className="publicJobModalHeader">
                            <div className="publicJobModalLogo">
                                {selectedLogo ? (
                                    <img src={selectedLogo} alt={`${companyName} logo`} />
                                ) : (
                                    <Building2 size={30} />
                                )}
                            </div>
                            <div>
                                <strong>{companyName}</strong>
                                <small>Job Opportunity</small>
                            </div>
                            <button onClick={closeDetails} disabled={applying}>
                                <X size={22} />
                            </button>
                        </header>

                        <div className="publicJobModalBody">
                            <span className="publicJobsEyebrow">AVAILABLE POSITION</span>
                            <h2>{selectedJob.role_name}</h2>

                            <div className="publicJobInfoGrid">
                                <div><MapPin /><span><small>Location</small><strong>{selectedJob.location || 'Not specified'}</strong></span></div>
                                <div><Banknote /><span><small>Salary</small><strong>{selectedJob.salary ? `Rs. ${Number(selectedJob.salary).toLocaleString()} ${selectedJob.salary_type || ''}` : 'Not specified'}</strong></span></div>
                                <div><CalendarDays /><span><small>Deadline</small><strong>{formatDate(selectedJob.deadline)}</strong></span></div>
                                <div><Users /><span><small>Openings</small><strong>{selectedJob.openings || 'Not specified'}</strong></span></div>
                                <div><Clock /><span><small>Experience</small><strong>{selectedJob.experience || 'Not specified'}</strong></span></div>
                                <div><Briefcase /><span><small>Job Type</small><strong>{selectedJob.job_type || 'Not specified'}</strong></span></div>
                            </div>

                            <div className="publicJobDetailSection">
                                <h3><FileText size={19} /> About the Job</h3>
                                <p>{selectedJob.overview || 'No job description provided.'}</p>
                            </div>

                            <div className="publicJobDetailSection">
                                <h3><CheckCircle size={19} /> Responsibilities</h3>
                                {displayList(selectedJob.responsibilities).length ? (
                                    <ul>
                                        {displayList(selectedJob.responsibilities).map((item, i) => <li key={i}>{item}</li>)}
                                    </ul>
                                ) : <p>Not specified.</p>}
                            </div>

                            <div className="publicJobDetailSection">
                                <h3><CheckCircle size={19} /> Required Skills</h3>
                                <div className="publicJobSkills">
                                    {displayList(selectedJob.tech_stack).length
                                        ? displayList(selectedJob.tech_stack).map((item, i) => <span key={i}>{item}</span>)
                                        : <p>Not specified.</p>}
                                </div>
                            </div>

                            <div className="publicJobDetailSection">
                                <h3><FileText size={19} /> Job Requirements</h3>
                                {displayList(selectedJob.job_criteria).length ? (
                                    <ul>
                                        {displayList(selectedJob.job_criteria).map((item, i) => <li key={i}>{item}</li>)}
                                    </ul>
                                ) : <p>Not specified.</p>}
                            </div>

                            <div className="publicJobDetailSection">
                                <h3><GraduationCap size={19} /> Education</h3>
                                {displayList(selectedJob.education).length ? (
                                    <ul>
                                        {displayList(selectedJob.education).map((item, i) => <li key={i}>{item}</li>)}
                                    </ul>
                                ) : <p>Not specified.</p>}
                            </div>
                        </div>

                        <footer className="publicJobModalFooter">
                            <button
                                className="publicJobApplyButton"
                                onClick={handleApply}
                                disabled={applying}
                            >
                                {applying ? 'Submitting...' : 'Apply Now'}
                            </button>
                        </footer>
                    </section>
                </div>
            )}
        </>
    );
}
