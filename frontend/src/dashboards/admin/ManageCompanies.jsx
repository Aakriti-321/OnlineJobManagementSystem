import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import {
    Building2, Search, Eye, Trash2, X, Mail, Phone,
    MapPin, Globe, RefreshCw, CalendarDays
} from 'lucide-react';

import AdminNavbar from './AdminNavbar';
import './ManageCompanies.css';

const SERVER = 'http://localhost:5000';
const COMPANY_API = `${SERVER}/api/company`;

const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`
});

// Same logo paths as the admin dashboard
const getImageUrl = (value) => {
    if (!value) return null;
    if (/^(https?:|data:)/.test(value)) return value;

    const path = value.replace(/\\/g, '/').replace(/^\/+/, '');

    return path.startsWith('uploads/')
        ? `${SERVER}/${path}`
        : `${SERVER}/uploads/company-logos/${path}`;
};

const getWebsiteUrl = (website) =>
    /^https?:\/\//i.test(website) ? website : `https://${website}`;

const HIDDEN_FIELDS = ['password', 'password_hash', 'token', 'reset_token', 'logo', 'company_id'];

const formatLabel = (key) =>
    key.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatValue = (key, value) => {
    if (value === null || value === undefined || value === '') {
        return 'Not provided';
    }

    return key === 'created_at'
        ? new Date(value).toLocaleString()
        : String(value);
};

const CompanyLogo = ({ company, large = false }) => {
    const [imageError, setImageError] = useState(false);
    const imageUrl = getImageUrl(
        company?.logo || company?.logo_url || company?.company_logo
    );

    useEffect(() => {
        setImageError(false);
    }, [imageUrl]);

    return (
        <div className={`company-logo ${large ? 'large' : ''}`}>
            {imageUrl && !imageError ? (
                <img
                    src={imageUrl}
                    alt={`${company.name} logo`}
                    onError={() => setImageError(true)}
                />
            ) : (
                <Building2 size={large ? 38 : 28} />
            )}
        </div>
    );
};

export default function ManageCompanies() {
    const navigate = useNavigate();

    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    const [selectedCompany, setSelectedCompany] = useState(null);
    const [deleteCompany, setDeleteCompany] = useState(null);

    const [deleting, setDeleting] = useState(false);

    const fetchCompanies = async (showToast = false) => {
        try {
            setLoading(true);

            const response = await fetch(`${COMPANY_API}/admin/all`, {
                headers: getHeaders()
            });
            const data = await response.json();

            if (!response.ok || data.success === false) {
                throw new Error(data.message || 'Failed to load companies');
            }

            setCompanies(data.companies || []);

            if (showToast) toast.success('Company list refreshed');
        } catch (error) {
            console.error('Fetch companies error:', error);
            toast.error(error.message || 'Unable to load companies');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCompanies();
    }, []);

    const filteredCompanies = companies.filter((company) => {
        const keyword = search.toLowerCase();

        return (
            company.name?.toLowerCase().includes(keyword) ||
            company.email?.toLowerCase().includes(keyword) ||
            company.address?.toLowerCase().includes(keyword)
        );
    });

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/');
    };

    const handleDelete = async () => {
        if (!deleteCompany) return;

        try {
            setDeleting(true);

            const response = await fetch(
                `${COMPANY_API}/${deleteCompany.company_id}`,
                { method: 'DELETE', headers: getHeaders() }
            );
            const data = await response.json();

            if (!response.ok || data.success === false) {
                throw new Error(data.message || 'Failed to delete company');
            }

            toast.success('Company deleted successfully!');

            setCompanies((prev) =>
                prev.filter(
                    (company) =>
                        company.company_id !== deleteCompany.company_id
                )
            );

            setDeleteCompany(null);
            setSelectedCompany(null);
        } catch (error) {
            console.error('Delete company error:', error);
            toast.error(error.message || 'Unable to delete company');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="admin-layout">
            <ToastContainer
                className="companies-toast"
                position="top-right"
                autoClose={3000}
                newestOnTop
                closeOnClick
                pauseOnHover
                theme="light"
            />

            <AdminNavbar onLogout={handleLogout} />

            <main className="admin-main">
                <div className="companies-header">
                    <div>
                        <h1>Manage Companies</h1>
                        <p>View and manage registered companies.</p>
                    </div>
                </div>

                <div className="companies-search">
                    <Search size={19} />
                    <input
                        type="text"
                        placeholder="Search company name, email or address..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {loading ? (
                    <div className="companies-loading">
                        <RefreshCw className="spin" size={28} />
                        <p>Loading companies...</p>
                    </div>
                ) : filteredCompanies.length === 0 ? (
                    <div className="companies-empty">
                        <Building2 size={42} />
                        <h3>No companies found</h3>
                        <p>
                            {search
                                ? 'Try searching with another keyword.'
                                : 'No companies have registered yet.'}
                        </p>
                    </div>
                ) : (
                    <div className="companies-grid">
                        {filteredCompanies.map((company) => (
                            <div className="company-card" key={company.company_id}>
                                <div className="company-card-top">
                                    <CompanyLogo company={company} />

                                    <div className="company-card-heading">
                                        <h3>{company.name}</h3>
                                        <span>ID: {company.company_id}</span>
                                    </div>
                                </div>

                                <div className="company-card-info">
                                    <p>
                                        <Mail size={16} />
                                        <span>{company.email || 'Not provided'}</span>
                                    </p>
                                    <p>
                                        <Phone size={16} />
                                        <span>{company.phone || 'Not provided'}</span>
                                    </p>
                                    <p>
                                        <MapPin size={16} />
                                        <span>{company.address || 'Not provided'}</span>
                                    </p>
                                    <p>
                                        <CalendarDays size={16} />
                                        <span>
                                            Joined:{' '}
                                            {company.created_at
                                                ? new Date(company.created_at).toLocaleDateString()
                                                : 'Not available'}
                                        </span>
                                    </p>
                                    <p>
                                        <Globe size={16} />
                                        {company.website ? (
                                            <a
                                                href={getWebsiteUrl(company.website)}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                {company.website}
                                            </a>
                                        ) : (
                                            <span>Not provided</span>
                                        )}
                                    </p>
                                </div>

                                {company.description && (
                                    <p className="company-card-about">
                                        {company.description}
                                    </p>
                                )}

                                <div className="company-card-actions">
                                    <button
                                        className="view-btn"
                                        onClick={() => setSelectedCompany(company)}
                                    >
                                        <Eye size={16} />
                                        View Details
                                    </button>
                                    <button
                                        className="delete-btn"
                                        aria-label="Delete company"
                                        onClick={() => setDeleteCompany(company)}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {selectedCompany && (
                <div
                    className="company-modal-overlay"
                    onClick={() => setSelectedCompany(null)}
                >
                    <div className="company-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Company Details</h2>
                            <button onClick={() => setSelectedCompany(null)}>
                                <X size={21} />
                            </button>
                        </div>

                        <div className="company-detail-content">
                            <CompanyLogo company={selectedCompany} large />

                            <h2>{selectedCompany.name}</h2>
                            <div className="company-detail-list">
                                {Object.entries(selectedCompany)
                                    .filter(([key]) => !HIDDEN_FIELDS.includes(key))
                                    .map(([key, value]) => (
                                        <p key={key}>
                                            <strong>{formatLabel(key)}:</strong>
                                            <span>{formatValue(key, value)}</span>
                                        </p>
                                    ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {deleteCompany && (
                <div className="company-modal-overlay">
                    <div className="delete-company-modal">
                        <div className="delete-modal-icon">
                            <Trash2 size={27} />
                        </div>

                        <h2>Delete Company?</h2>

                        <p>
                            Are you sure you want to delete{' '}
                            <strong>{deleteCompany.name}</strong>? This action
                            cannot be undone.
                        </p>

                        <div className="modal-actions">
                            <button
                                className="cancel-btn"
                                onClick={() => setDeleteCompany(null)}
                                disabled={deleting}
                            >
                                Cancel
                            </button>
                            <button
                                className="confirm-delete-btn"
                                onClick={handleDelete}
                                disabled={deleting}
                            >
                                <Trash2 size={16} />
                                {deleting ? 'Deleting...' : 'Delete Company'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}