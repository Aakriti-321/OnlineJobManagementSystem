
import React, { useEffect, useState } from "react";
import {
    Search,
    Users,
    Briefcase,
    Building2,
    MapPin,
    Clock,
    CalendarDays,
    ArrowLeft,
    FileText,
    Eye,
    Mail,
    Phone,
    UserRound,
    LoaderCircle,
    Inbox,
    Filter
} from "lucide-react";

import "./Application.css";

const SERVER = "http://localhost:5000";
const API = `${SERVER}/api`;

const getCompanyLogo = (logo) => {
    if (!logo) return "";

    if (logo.startsWith("http")) return logo;

    if (logo.startsWith("/")) {
        return `${SERVER}${logo}`;
    }

    if (logo.startsWith("uploads/")) {
        return `${SERVER}/${logo}`;
    }

    return `${SERVER}/uploads/company-logos/${logo}`;
};

const Application = () => {
    const [jobs, setJobs] = useState([]);
    const [applicants, setApplicants] = useState([]);

    const [selectedJob, setSelectedJob] = useState(null);

    const [loading, setLoading] = useState(true);
    const [applicantLoading, setApplicantLoading] = useState(false);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const token = localStorage.getItem("token");

    useEffect(() => {
        fetchCompanyJobs();
    }, []);

    // =================================
    // FETCH COMPANY JOBS
    // =================================

    const fetchCompanyJobs = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API}/jobs/company/applications`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not load jobs."
                );
            }

            setJobs(data.jobs || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // =================================
    // FETCH APPLICANTS
    // =================================

    const fetchApplicants = async (job) => {
        try {
            setSelectedJob(job);
            setError("");
            setApplicantLoading(true);

            setApplicants([]);
            setSearch("");
            setStatusFilter("all");

            const response = await fetch(
                `${API}/application/company/${job.job_id}/applicants`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not load applicants."
                );
            }

            setApplicants(data.applicants || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setApplicantLoading(false);
        }
    };

    // =================================
    // CHANGE APPLICATION STATUS
    // =================================

    const changeStatus = async (id, status) => {
        try {
            setError("");

            const response = await fetch(
                `${API}/application/company/${id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ status })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not update status."
                );
            }

            setApplicants((list) =>
                list.map((item) =>
                    item.application_id === id
                        ? { ...item, status }
                        : item
                )
            );

        } catch (err) {
            setError(err.message);
        }
    };

    // =================================
    // FILTER APPLICANTS
    // =================================

    const filteredApplicants = applicants.filter((applicant) => {
        const name = applicant.username || "";
        const email = applicant.email || "";

        const matchesSearch =
            name.toLowerCase().includes(search.toLowerCase()) ||
            email.toLowerCase().includes(search.toLowerCase());

        const matchesStatus =
            statusFilter === "all" ||
            (applicant.status || "pending").toLowerCase() ===
                statusFilter.toLowerCase();

        return matchesSearch && matchesStatus;
    });

    // =================================
    // FORMAT DATE
    // =================================

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    };

    // =================================
    // OPEN RESUME
    // =================================

    const openResume = async (userId) => {
        const tab = window.open("", "_blank");

        try {
            const response = await fetch(
                `${API}/user/resume/${userId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error("Could not access this resume.");
            }

            const blob = new Blob(
                [await response.blob()],
                { type: "application/pdf" }
            );

            const url = URL.createObjectURL(blob);

            if (tab) {
                tab.location.href = url;
            } else {
                const link = document.createElement("a");
                link.href = url;
                link.download = "resume.pdf";
                link.click();
            }

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 60000);

        } catch (err) {
            tab?.close();
            setError(err.message);
        }
    };

    // =================================
    // TOTAL APPLICANTS
    // =================================

    const totalApplicants = jobs.reduce(
        (total, job) =>
            total + Number(job.applicant_count || 0),
        0
    );

    // =================================
    // COMPANY LOGO
    // =================================

    const renderCompanyLogo = (logo, companyName) => {
        const logoSrc = getCompanyLogo(logo);

        return (
            <div className="companyJobLogo">
                {logoSrc ? (
                    <img
                        src={logoSrc}
                        alt={`${companyName || "Company"} logo`}
                        onError={(e) => {
                            e.currentTarget.style.display = "none";
                            e.currentTarget.parentElement.classList.add(
                                "logoFallback"
                            );
                        }}
                    />
                ) : (
                    <Building2 size={27} />
                )}
            </div>
        );
    };

    // =================================
    // PAGE
    // =================================

    return (
        <div className="companyApplications">

            {/* PAGE HEADER */}

            <div className="applicationsHeader">
                <div>
                    

                    <h1>Applications</h1>

                    <p>
                        Manage job applications and review candidates
                        who have applied to your openings.
                    </p>
                </div>
            </div>

            {/* STATISTICS */}

            {!selectedJob && (
                <div className="applicationStats">

                    <div className="applicationStatCard">
                        <div className="statIcon blue">
                            <Briefcase />
                        </div>

                        <div>
                            <span>Total Jobs</span>
                            <h2>{jobs.length}</h2>
                        </div>
                    </div>

                    <div className="applicationStatCard">
                        <div className="statIcon purple">
                            <Users />
                        </div>

                        <div>
                            <span>Total Applicants</span>
                            <h2>{totalApplicants}</h2>
                        </div>
                    </div>

                    <div className="applicationStatCard">
                        <div className="statIcon green">
                            <FileText />
                        </div>

                        <div>
                            <span>Jobs Receiving Applications</span>
                            <h2>
                                {
                                    jobs.filter(
                                        (job) =>
                                            Number(job.applicant_count) > 0
                                    ).length
                                }
                            </h2>
                        </div>
                    </div>

                </div>
            )}

            {/* JOB LIST */}

            {!selectedJob && (
                <section className="applicationContent">

                    <div className="applicationSectionHeader">
                        <div>
                            <h2>Your Job Openings</h2>
                            <p>
                                Select a job to see its applicants.
                            </p>
                        </div>

                       
                    </div>

                    {loading ? (
                        <div className="applicationLoading">
                            <LoaderCircle
                                className="spin"
                                size={30}
                            />
                            <p>Loading your jobs...</p>
                        </div>
                    ) : error ? (
                        <div className="applicationError">
                            {error}
                        </div>
                    ) : jobs.length === 0 ? (
                        <div className="applicationEmpty">
                            <Inbox size={48} />
                            <h3>No jobs posted yet</h3>
                            <p>
                                Your posted jobs will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="companyJobGrid">

                            {jobs.map((job) => (
                                <div
                                    className="companyApplicationJob"
                                    key={job.job_id}
                                >

                                    <div className="companyJobTop">

                                        {renderCompanyLogo(
                                            job.company_logo,
                                            job.company_name
                                        )}

                                        <span
                                            className={`jobStatus ${
                                                job.status === "active"
                                                    ? "active"
                                                    : "closed"
                                            }`}
                                        >
                                            {job.status || "Unknown"}
                                        </span>

                                    </div>

                                    <h3>{job.role_name}</h3>

                                    <p className="companyJobName">
                                        {job.company_name}
                                    </p>

                                    <div className="companyJobDetails">

                                        <span>
                                            <MapPin size={15} />
                                            {job.location || "Not specified"}
                                        </span>

                                        <span>
                                            <Clock size={15} />
                                            {job.job_type || "Not specified"}
                                        </span>

                                        <span>
                                            <CalendarDays size={15} />
                                            Posted: {formatDate(job.post_date)}
                                        </span>

                                    </div>

                                    <div className="jobApplicantCount">
                                        <div>
                                            <Users size={19} />
                                            <span>Applicants</span>
                                        </div>

                                        <strong>
                                            {Number(job.applicant_count || 0)}
                                        </strong>
                                    </div>

                                    <button
                                        className="viewApplicantsBtn"
                                        type="button"
                                        onClick={() => fetchApplicants(job)}
                                    >
                                        View Applicants
                                        <Eye size={17} />
                                    </button>

                                </div>
                            ))}

                        </div>
                    )}

                </section>
            )}

            {/* APPLICANTS VIEW */}

            {selectedJob && (
                <section className="applicationContent">

                    {/* BACK BUTTON */}

                    <button
                        className="backToJobs"
                        type="button"
                        onClick={() => {
                            setSelectedJob(null);
                            setApplicants([]);
                            setError("");
                        }}
                    >
                        <ArrowLeft size={18} />
                        Back to all jobs
                    </button>

                    {/* SELECTED JOB HEADER */}

                    <div className="selectedJobHeader">

                        <div className="selectedJobIdentity">

                            <div className="selectedJobLogo">
                                {getCompanyLogo(selectedJob.company_logo) ? (
                                    <img
                                        src={getCompanyLogo(
                                            selectedJob.company_logo
                                        )}
                                        alt={`${selectedJob.company_name} logo`}
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                            e.currentTarget.parentElement.classList.add(
                                                "logoFallback"
                                            );
                                        }}
                                    />
                                ) : (
                                    <Building2 size={30} />
                                )}
                            </div>

                            <div>
                                <span className="applicationsEyebrow">
                                    APPLICATION MANAGEMENT
                                </span>

                                <h2>{selectedJob.role_name}</h2>

                                <p>
                                    {selectedJob.company_name} ·{" "}
                                    {selectedJob.location ||
                                        "Location not specified"}
                                </p>

                                <p className="selectedJobDescription">
                                    Review candidates, compare their
                                    qualifications, and manage their
                                    application status.
                                </p>
                            </div>

                        </div>

                        <div className="selectedJobApplicants">
                            <Users size={24} />

                            <div>
                                <strong>{applicants.length}</strong>
                                <span>Applicants</span>
                            </div>
                        </div>

                    </div>

                    {/* SEARCH AND FILTER */}

                    <div className="applicantToolbar">

                        <div className="applicantSearch">
                            <Search size={19} />

                            <input
                                type="text"
                                placeholder="Search by name or email..."
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                            />
                        </div>

                        <div className="applicantFilter">
                            <Filter size={17} />

                            <select
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
                            >
                                <option value="all">
                                    All Statuses
                                </option>

                                <option value="pending">
                                    Pending
                                </option>

                                <option value="shortlisted">
                                    Shortlisted
                                </option>

                                <option value="selected">
                                    Selected
                                </option>

                                <option value="accepted">
                                    Accepted
                                </option>

                                <option value="rejected">
                                    Rejected
                                </option>
                            </select>
                        </div>

                    </div>

                    {/* ERROR */}

                    {error && (
                        <div
                            className="applicationError"
                            role="alert"
                        >
                            {error}
                        </div>
                    )}

                    {/* APPLICANT LOADING */}

                    {applicantLoading ? (
                        <div className="applicationLoading">
                            <LoaderCircle
                                className="spin"
                                size={30}
                            />
                            <p>Loading applicants...</p>
                        </div>
                    ) : filteredApplicants.length === 0 ? (
                        <div className="applicationEmpty">
                            <Inbox size={45} />
                            <h3>No applicants found</h3>
                            <p>
                                No applications match your search.
                            </p>
                        </div>
                    ) : (

                        /* APPLICANT LIST */

                        <div className="applicantList">

                            {filteredApplicants.map((applicant) => (

                                <div
                                    className="applicantCard"
                                    key={applicant.application_id}
                                >

                                    {/* AVATAR */}

                                    <div className="applicantAvatar">
                                        <UserRound size={26} />
                                    </div>

                                    {/* CANDIDATE INFORMATION */}

                                    <div className="applicantInformation">

                                        <h3>
                                            {applicant.username ||
                                                "Unnamed Candidate"}
                                        </h3>

                                        <div className="applicantContact">

                                            <span>
                                                <Mail size={15} />
                                                {applicant.email ||
                                                    "Email not provided"}
                                            </span>

                                            <span>
                                                <Phone size={15} />
                                                {applicant.phone ||
                                                    "Not provided"}
                                            </span>

                                        </div>

                                        <p className="applicationDate">
                                            Applied on{" "}
                                            {applicant.applied_at
                                                ? new Date(
                                                    applicant.applied_at
                                                ).toLocaleString()
                                                : "Not available"}
                                        </p>

                                        <p>
                                            <strong>Match score:</strong>{" "}
                                            {applicant.match_score == null
                                                ? "Not available"
                                                : `${applicant.match_score}%`}
                                        </p>

                                        {/* CANDIDATE DETAILS */}

                                        <details className="applicantDetails">

                                            <summary>
                                                View candidate details
                                            </summary>

                                            <p>
                                                <strong>Address:</strong>{" "}
                                                {applicant.address ||
                                                    "Not provided"}
                                            </p>

                                            <p>
                                                <strong>Education:</strong>{" "}
                                                {applicant.education ||
                                                    "Not provided"}
                                            </p>

                                            <p>
                                                <strong>Experience:</strong>{" "}
                                                {applicant.experience ||
                                                    "Not provided"}
                                            </p>

                                            <p>
                                                <strong>Skills:</strong>{" "}
                                                {Array.isArray(applicant.skills)
                                                    ? applicant.skills.join(", ")
                                                    : applicant.skills ||
                                                      "Not provided"}
                                            </p>

                                            <p>
                                                <strong>Matched skills:</strong>{" "}
                                                {applicant.matched_skills?.join(
                                                    ", "
                                                ) || "None"}
                                            </p>

                                            <p>
                                                <strong>Missing skills:</strong>{" "}
                                                {applicant.missing_skills?.join(
                                                    ", "
                                                ) || "None"}
                                            </p>

                                            {Object.entries(
                                                applicant.match_components || {}
                                            ).map(([name, value]) => (
                                                <p key={name}>
                                                    <strong>{name}:</strong>{" "}
                                                    {value}%
                                                </p>
                                            ))}

                                        </details>

                                    </div>

                                    {/* APPLICANT ACTIONS */}

                                    <div className="applicantActions">

                                        <span
                                            className={`applicationStatus ${
                                                (
                                                    applicant.status ||
                                                    "pending"
                                                ).toLowerCase()
                                            }`}
                                        >
                                            {applicant.status || "Pending"}
                                        </span>

                                        <label className="applicantStatusControl">

                                            Update status

                                            <select
                                                value={
                                                    applicant.status ||
                                                    "pending"
                                                }
                                                onChange={(e) =>
                                                    changeStatus(
                                                        applicant.application_id,
                                                        e.target.value
                                                    )
                                                }
                                            >
                                                {[
                                                    "pending",
                                                    "shortlisted",
                                                    "selected",
                                                    "accepted",
                                                    "rejected"
                                                ].map((status) => (
                                                    <option
                                                        key={status}
                                                        value={status}
                                                    >
                                                        {status.charAt(0).toUpperCase() +
                                                            status.slice(1)}
                                                    </option>
                                                ))}
                                            </select>

                                        </label>

                                        {applicant.resume ? (
                                            <button
                                                className="resumeButton"
                                                type="button"
                                                onClick={() =>
                                                    openResume(
                                                        applicant.user_id
                                                    )
                                                }
                                            >
                                                <FileText size={17} />
                                                View Resume
                                            </button>
                                        ) : (
                                            <span className="noResume">
                                                No resume
                                            </span>
                                        )}

                                    </div>

                                </div>

                            ))}

                        </div>
                    )}

                </section>
            )}

        </div>
    );
};

export default Application;
