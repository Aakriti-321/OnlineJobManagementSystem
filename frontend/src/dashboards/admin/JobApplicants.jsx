
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    Users,
    ArrowLeft,
    Mail,
    Phone,
    MapPin,
    GraduationCap,
    Briefcase,
    Calendar,
    FileText,
    Eye,
    X,
    Award
} from 'lucide-react';

import AdminNavbar from './AdminNavbar';
import './JobApplicants.css';

const API = 'http://localhost:5000/api';

const formatDate = (date) => {
    if (!date) return 'Not available';

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return 'Not available';

    return parsed.toLocaleString();
};

const formatList = (value) => {
    if (!value) return [];

    if (Array.isArray(value)) return value;

    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [value];
        } catch {
            return value.split(',').map(item => item.trim()).filter(Boolean);
        }
    }

    return [String(value)];
};

const JobApplicants = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [jobName, setJobName] = useState('');
    const [companyName, setCompanyName] = useState('');
    const [applicants, setApplicants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedApplicant, setSelectedApplicant] = useState(null);

    const token = localStorage.getItem('token');

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/', { replace: true });
    };

    useEffect(() => {
        const fetchApplicants = async () => {
            try {
                setLoading(true);
                setError('');

                if (!token) {
                    navigate('/', { replace: true });
                    return;
                }

                const response = await fetch(
                    `${API}/application/admin/${id}/applicants`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                if (response.status === 401 || response.status === 403) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    navigate('/', { replace: true });
                    return;
                }

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Failed to load applicants.');
                }

                setJobName(data.jobName || 'Job Applicants');
                setCompanyName(data.companyName || '');
                setApplicants(data.applicants || []);

            } catch (err) {
                console.error('Applicants error:', err);
                setError(err.message || 'Something went wrong.');
            } finally {
                setLoading(false);
            }
        };

        fetchApplicants();
    }, [id]);

    const openResume = async (userId) => {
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
                throw new Error('Could not open this resume.');
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            window.open(url, '_blank', 'noopener,noreferrer');

            setTimeout(() => window.URL.revokeObjectURL(url), 60000);

        } catch (err) {
            alert(err.message);
        }
    };

    const getStatusClass = (status) => {
        const value = String(status || 'pending').toLowerCase();
        return value.replace(/\s+/g, '-');
    };

    return (
        <div className="adminApplicantsPage">
            <AdminNavbar onLogout={handleLogout} />

            <main className="adminApplicantsMain">

                <button
                    type="button"
                    className="adminApplicantsBack"
                    onClick={() => navigate('/admin')}
                >
                    <ArrowLeft size={17} />
                    Back to Dashboard
                </button>

                <div className="adminApplicantsHeading">
                    <div>
                        <span className="adminApplicantsEyebrow">
                            APPLICATION MANAGEMENT
                        </span>

                        <h1>{jobName || 'Job Applicants'}</h1>

                        {companyName && <p>{companyName}</p>}
                    </div>

                    <div className="adminApplicantsTotal">
                        <Users size={21} />
                        <div>
                            <strong>{applicants.length}</strong>
                            <span>Total Applicants</span>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="adminApplicantsError">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="adminApplicantsState">
                        Loading applicants...
                    </div>
                ) : applicants.length === 0 ? (
                    <div className="adminApplicantsEmpty">
                        <Users size={42} />
                        <h3>No applicants yet</h3>
                        <p>
                            No one has applied for this job yet.
                        </p>
                    </div>
                ) : (
                    <div className="adminApplicantsList">
                        {applicants.map((applicant) => {
                            const skills = formatList(applicant.skills);

                            return (
                                <article
                                    className="adminApplicantCard"
                                    key={applicant.application_id}
                                >
                                    <div className="adminApplicantTop">
                                        <div className="adminApplicantAvatar">
                                            {(applicant.username || 'U')
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div className="adminApplicantIdentity">
                                            <h3>
                                                {applicant.username || 'Unknown Applicant'}
                                            </h3>

                                            <span>
                                                Application #{applicant.application_id}
                                            </span>
                                        </div>

                                        <span
                                            className={`adminApplicantStatus ${getStatusClass(applicant.status)}`}
                                        >
                                            {applicant.status || 'Pending'}
                                        </span>
                                    </div>

                                    <div className="adminApplicantInfoGrid">
                                        <div>
                                            <Mail size={16} />
                                            <span>{applicant.email || 'No email'}</span>
                                        </div>

                                        <div>
                                            <Phone size={16} />
                                            <span>{applicant.phone || 'No phone'}</span>
                                        </div>

                                        <div>
                                            <Calendar size={16} />
                                            <span>
                                                Applied: {formatDate(applicant.applied_at)}
                                            </span>
                                        </div>

                                        <div>
                                            <MapPin size={16} />
                                            <span>{applicant.address || 'Address not provided'}</span>
                                        </div>
                                    </div>

                                    <div className="adminApplicantDetails">
                                        <div className="adminApplicantDetail">
                                            <GraduationCap size={18} />
                                            <div>
                                                <span>Education</span>
                                                <p>{applicant.education || 'Not provided'}</p>
                                            </div>
                                        </div>

                                        <div className="adminApplicantDetail">
                                            <Briefcase size={18} />
                                            <div>
                                                <span>Experience</span>
                                                <p>{applicant.experience || 'Not provided'}</p>
                                            </div>
                                        </div>

                                        <div className="adminApplicantDetail">
                                            <Award size={18} />
                                            <div>
                                                <span>Match Score</span>
                                                <p>
                                                    {applicant.match_score !== null &&
                                                    applicant.match_score !== undefined
                                                        ? `${applicant.match_score}%`
                                                        : 'Not calculated'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="adminApplicantSkills">
                                        <h4>Skills</h4>

                                        {skills.length > 0 ? (
                                            <div className="adminApplicantSkillTags">
                                                {skills.map((skill, index) => (
                                                    <span key={`${skill}-${index}`}>
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p>No skills provided.</p>
                                        )}
                                    </div>

                                    <div className="adminApplicantActions">
                                        <button
                                            type="button"
                                            className="adminApplicantViewButton"
                                            onClick={() => setSelectedApplicant(applicant)}
                                        >
                                            <Eye size={16} />
                                            View Full Details
                                        </button>

                                        <button
                                            type="button"
                                            className="adminApplicantResumeButton"
                                            disabled={!applicant.resume}
                                            onClick={() => openResume(applicant.user_id)}
                                        >
                                            <FileText size={16} />
                                            View Resume
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>

            {selectedApplicant && (
                <div
                    className="adminApplicantModalOverlay"
                    onClick={() => setSelectedApplicant(null)}
                >
                    <div
                        className="adminApplicantModal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="adminApplicantModalHeader">
                            <div>
                                <span>APPLICANT PROFILE</span>
                                <h2>{selectedApplicant.username || 'Applicant Details'}</h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedApplicant(null)}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="adminApplicantModalBody">
                            {[
                                ['Email', selectedApplicant.email],
                                ['Phone', selectedApplicant.phone],
                                ['Address', selectedApplicant.address],
                                ['Education', selectedApplicant.education],
                                ['Experience', selectedApplicant.experience],
                                ['Skills', formatList(selectedApplicant.skills).join(', ')],
                                ['Application Status', selectedApplicant.status],
                                ['Applied At', formatDate(selectedApplicant.applied_at)],
                                ['Match Score', selectedApplicant.match_score != null
                                    ? `${selectedApplicant.match_score}%`
                                    : 'Not calculated'],
                                ['Match Components', selectedApplicant.match_components
                                    ? JSON.stringify(selectedApplicant.match_components, null, 2)
                                    : 'Not available']
                            ].map(([label, value]) => (
                                <div className="adminApplicantModalField" key={label}>
                                    <span>{label}</span>
                                    <p>{value || 'Not provided'}</p>
                                </div>
                            ))}
                        </div>

                        <div className="adminApplicantModalFooter">
                            <button
                                type="button"
                                onClick={() => setSelectedApplicant(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default JobApplicants;
