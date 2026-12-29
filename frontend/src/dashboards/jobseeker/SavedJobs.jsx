import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Bookmark,
    BookmarkX,
    Building2,
    MapPin,
    Briefcase,
    Banknote,
    CalendarDays,
    Clock,
    Search,
    CheckCircle
} from "lucide-react";

import JobseekerNavbar from "./JobseekerNavbar.jsx";
import "./SavedJobs.css";

const SERVER = "http://localhost:5000";
const getLogoUrl = (logo) => {
    if (!logo) return null;

    if (logo.startsWith("http")) return logo;

    const filename = logo.split(/[\\/]/).pop();

    return `${SERVER}/uploads/company-logos/${filename}`;
};

const getSalary = (job) => {
    if (!job.salary) return "Not specified";

    return `Rs. ${Number(job.salary).toLocaleString()} ${job.salary_type || ""}`;
};

const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

const SavedJobs = ({ user, onLogout }) => {
    const navigate = useNavigate();

    const [savedJobs, setSavedJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [removingId, setRemovingId] = useState(null);
    const [applyingId, setApplyingId] = useState(null);
    const [message, setMessage] = useState("");

    const token = localStorage.getItem("token");

    const currentUser = user || (() => {
        try {
            return JSON.parse(localStorage.getItem("user"));
        } catch {
            return null;
        }
    })();

    // Fetch saved jobs
    const fetchSavedJobs = async () => {
        try {
            setLoading(true);
            setError("");

            if (!token) {
                navigate("/");
                return;
            }

            const response = await fetch(
                `${SERVER}/api/savedjobs`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not load saved jobs.");
            }

            setSavedJobs(data.savedJobs || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSavedJobs();
    }, []);

    // Remove saved job
    const handleRemove = async (jobId) => {
        try {
            setRemovingId(jobId);
            setMessage("");

            const response = await fetch(
                `${SERVER}/api/savedjobs/job/${jobId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not remove job.");
            }

            setSavedJobs(previous =>
                previous.filter(job => job.job_id !== jobId)
            );

            setMessage("Job removed from saved jobs.");

        } catch (err) {
            setError(err.message);
        } finally {
            setRemovingId(null);
        }
    };

    // Apply for saved job
    const handleApply = async (jobId) => {
        try {
            setApplyingId(jobId);
            setMessage("");
            setError("");

            const response = await fetch(
                `${SERVER}/api/application/apply/${jobId}`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Application failed.");
            }

            setMessage(data.message || "Application submitted successfully.");

        } catch (err) {
            setError(err.message);
        } finally {
            setApplyingId(null);
        }
    };

    return (
        <div className="savedJobsPage">
            <JobseekerNavbar
                user={currentUser}
                onLogout={onLogout}
            />

            <main className="savedJobsContainer">

                <div className="savedJobsHeader">
                    <div>
                        <span className="savedJobsSubtitle">
                            YOUR CAREER JOURNEY
                        </span>

                        <h1>Saved Jobs</h1>

                        <p>
                            Keep track of opportunities you want to apply for.
                        </p>
                    </div>

                    <div className="savedJobsCount">
                        <Bookmark size={20} />
                        <span>{savedJobs.length} Saved</span>
                    </div>
                </div>

                {message && (
                    <div className="savedJobsSuccess">
                        <CheckCircle size={17} />
                        {message}
                    </div>
                )}

                {error && (
                    <div className="savedJobsError">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="savedJobsState">
                        <div className="savedJobsLoader"></div>
                        <p>Loading your saved jobs...</p>
                    </div>
                ) : savedJobs.length === 0 ? (
                    <div className="savedJobsEmpty">
                        <div className="savedJobsEmptyIcon">
                            <Bookmark size={35} />
                        </div>

                        <h2>No saved jobs yet</h2>

                        <p>
                            Jobs you save while browsing will appear here.
                        </p>

                        <button
                            onClick={() => navigate("/findjobs")}
                            className="savedJobsBrowseBtn"
                        >
                            <Search size={17} />
                            Browse Jobs
                        </button>
                    </div>
                ) : (
                    <div className="savedJobsGrid">

                        {savedJobs.map(job => {
                            const logo = getLogoUrl(job.company_logo);

                            const isClosed =
                                job.status !== "active" ||
                                (job.deadline &&
                                    new Date(job.deadline).setHours(0, 0, 0, 0) <
                                    new Date().setHours(0, 0, 0, 0));

                            return (
                                <article
                                    className="savedJobCard"
                                    key={job.saved_id}
                                >
                                    <div className="savedJobTop">

                                      <div className="savedJobCompany">
    {logo ? (
        <img
            src={logo}
            alt={job.company_name || "Company"}
            className="savedJobLogo"
            onError={(e) => {
                e.currentTarget.style.display = "none";
            }}
        />
    ) : (
        <div className="savedJobLogoFallback">
            <Building2 size={30} />
        </div>
    )}

    <div>
        <h3>{job.company_name || "Company"}</h3>
        <span>Saved job</span>
    </div>
</div>

                                        <button
                                            className="savedJobRemove"
                                            onClick={() => handleRemove(job.job_id)}
                                            disabled={removingId === job.job_id}
                                            title="Remove saved job"
                                        >
                                            <BookmarkX size={19} />
                                        </button>
                                    </div>

                                    <h2 className="savedJobTitle">
                                        {job.role_name}
                                    </h2>

                                    <div className="savedJobInfo">
                                        <span>
                                            <MapPin size={15} />
                                            {job.location || "Not specified"}
                                        </span>

                                        <span>
                                            <Briefcase size={15} />
                                            {job.job_type || "Not specified"}
                                        </span>

                                        <span>
                                            <Banknote size={15} />
                                            {getSalary(job)}
                                        </span>

                                        <span>
                                            <CalendarDays size={15} />
                                            Deadline: {formatDate(job.deadline)}
                                        </span>
                                    </div>

                                    <div className="savedJobBottom">
                                        <span className={
                                            isClosed
                                                ? "savedJobStatus closed"
                                                : "savedJobStatus active"
                                        }>
                                            <Clock size={14} />
                                            {isClosed ? "Closed" : "Open"}
                                        </span>

                                        <button
                                            className="savedJobApplyBtn"
                                            disabled={
                                                isClosed ||
                                                applyingId === job.job_id
                                            }
                                            onClick={() => handleApply(job.job_id)}
                                        >
                                            {applyingId === job.job_id
                                                ? "Applying..."
                                                : "Apply Now"}
                                        </button>
                                    </div>
                                </article>
                            );
                        })}

                    </div>
                )}

            </main>
        </div>
    );
};

export default SavedJobs;
