
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Building2,
    MapPin,
    Briefcase,
    Banknote,
    CalendarDays,
    Clock,
    FileText,
    Search,
    CheckCircle,
    XCircle,
    Hourglass
} from "lucide-react";

import JobseekerNavbar from "./JobseekerNavbar.jsx";
import "./MyApplications.css";

const SERVER = "http://localhost:5000";

const getLogoUrl = (logo) => {
    if (!logo) return null;
    if (logo.startsWith("http")) return logo;

    return `${SERVER}/${logo.replace(/^\/+/, "")}`;
};

const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

const getStatus = (status) => {
    const value = String(status || "pending").trim().toLowerCase();
    if (value === 'shortlisted') return { label: 'Shortlisted', className: 'shortlisted', icon: <CheckCircle size={15} /> };

    if (value === "accepted" || value === "approved" || value === "selected") {
        return {
            label: value === "selected" ? "Selected" : "Accepted",
            className: "accepted",
            icon: <CheckCircle size={15} />
        };
    }

    if (value === "rejected") {
        return {
            label: "Rejected",
            className: "rejected",
            icon: <XCircle size={15} />
        };
    }

    if (value !== 'pending') return { label: value.charAt(0).toUpperCase() + value.slice(1), className: 'pending', icon: <Hourglass size={15} /> };
    return {
        label: "Pending",
        className: "pending",
        icon: <Hourglass size={15} />
    };
};

export default function MyApplications({ onLogout }) {
    const navigate = useNavigate();

    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const token = localStorage.getItem("token");

    let currentUser = null;

    try {
        currentUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        currentUser = null;
    }

    useEffect(() => {
        let active = true;
        const fetchApplications = async (initial = false) => {
            try {
                if (initial) setLoading(true);
                setError("");

                const response = await fetch(
                    `${SERVER}/api/application/user`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Could not load applications");
                }

                if (active) setApplications(data.applications || []);
            } catch (err) {
                if (active) setError(err.message || "Something went wrong.");
            } finally {
                if (active) setLoading(false);
            }
        };

        if (token) {
            fetchApplications(true);
            const refresh = () => { if (document.visibilityState === 'visible') fetchApplications(); };
            const timer = window.setInterval(refresh, 30000);
            window.addEventListener('focus', refresh);
            document.addEventListener('visibilitychange', refresh);
            return () => {
                active = false;
                clearInterval(timer);
                window.removeEventListener('focus', refresh);
                document.removeEventListener('visibilitychange', refresh);
            };
        } else {
            setError("Please log in to view your applications.");
            setLoading(false);
        }
    }, [token]);

    return (
        <div className="myApplicationsPage">
            <JobseekerNavbar user={currentUser} onLogout={onLogout} />

            <main className="myApplicationsContainer">
                <div className="myApplicationsHeader">
                    <div>
                        <span className="myApplicationsSubtitle">
                            YOUR JOB SEARCH
                        </span>
                        <h1>My Applications</h1>
                        <p>Track the status of jobs you have applied for.</p>
                    </div>

                    <div className="applicationsCount">
                        <FileText size={19} />
                        {applications.length} Applications
                    </div>
                </div>

                {!loading && !error && (
                    <div className="applicationStats">
                        <div className="applicationStatCard">
                            <span>Total Applications</span>
                            <h2>{applications.length}</h2>
                        </div>

                        <div className="applicationStatCard">
                            <span>Pending</span>
                            <h2>
                                {applications.filter(a =>
                                    String(a.application_status || "pending").toLowerCase() === 'pending'
                                ).length}
                            </h2>
                        </div>

                        <div className="applicationStatCard">
                            <span>Shortlisted</span>
                            <h2>{applications.filter(a => String(a.application_status || '').toLowerCase() === 'shortlisted').length}</h2>
                        </div>

                        <div className="applicationStatCard">
                            <span>Accepted</span>
                            <h2>
                                {applications.filter(a =>
                                    ["accepted", "approved", "selected"].includes(
                                        String(a.application_status || "").toLowerCase()
                                    )
                                ).length}
                            </h2>
                        </div>

                        <div className="applicationStatCard">
                            <span>Rejected</span>
                            <h2>
                                {applications.filter(a =>
                                    String(a.application_status || "").toLowerCase() === "rejected"
                                ).length}
                            </h2>
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="applicationsMessage">
                        <div className="applicationsLoader"></div>
                        <p>Loading your applications...</p>
                    </div>
                )}

                {error && (
                    <div className="applicationsError">
                        {error}
                    </div>
                )}

                {!loading && !error && applications.length === 0 && (
                    <div className="applicationsEmpty">
                        <div className="applicationsEmptyIcon">
                            <Search size={32} />
                        </div>
                        <h2>No applications yet</h2>
                        <p>
                            Jobs you apply for will appear here.
                        </p>
                        <button onClick={() => navigate("/findjobs")}>
                            Browse Jobs
                        </button>
                    </div>
                )}

                {!loading && !error && applications.length > 0 && (
                    <div className="applicationsGrid">
                        {applications.map((application) => {
                            const status = getStatus(application.application_status);
                            const logo = getLogoUrl(application.company_logo);

                            return (
                                <div
                                    className="applicationCard"
                                    key={application.application_id}
                                >
                                    <div className="applicationCardTop">
                                        <div className="applicationCompany">
                                            {logo ? (
                                                <img
                                                    src={logo}
                                                    alt="Company logo"
                                                    className="applicationLogo"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none";
                                                    }}
                                                />
                                            ) : (
                                                <div className="applicationLogoFallback">
                                                    <Building2 size={23} />
                                                </div>
                                            )}

                                            <div>
                                                <h3>
                                                    {application.company_name || "Company"}
                                                </h3>
                                                <span>Applied job</span>
                                            </div>
                                        </div>

                                        <div className={`applicationStatus ${status.className}`}>
                                            {status.icon}
                                            {status.label}
                                        </div>
                                    </div>

                                    <h2 className="applicationJobTitle">
                                        {application.role_name}
                                    </h2>

                                    <div className="applicationDetails">
                                        <span>
                                            <MapPin />
                                            {application.location || "Not specified"}
                                        </span>

                                        <span>
                                            <Briefcase />
                                            {application.job_type || "Not specified"}
                                        </span>

                                        <span>
                                            <Banknote />
                                            {application.salary
                                                ? `Rs. ${Number(application.salary).toLocaleString()} ${application.salary_type || ""}`
                                                : "Salary not specified"}
                                        </span>

                                        <span>
                                            <Clock />
                                            {application.experience || "Not specified"}
                                        </span>
                                    </div>

                                    <div className="applicationCardBottom">
                                        <div className="applicationDates">
                                            <span>
                                                <CalendarDays size={14} />
                                                Applied: {formatDate(application.applied_at)}
                                            </span>

                                            {application.deadline && (
                                                <span>
                                                    Deadline: {formatDate(application.deadline)}
                                                </span>
                                            )}
                                        </div>

                                
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
