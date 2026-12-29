
import React, { useEffect, useState } from 'react';
import {
    Building2,
    Save,
    Upload,
    Image as ImageIcon,
    X,
    Loader2,
    CheckCircle,
    AlertCircle
} from 'lucide-react';

import './CompanyProfile.css';

const API = 'http://localhost:5000/api';
const SERVER = 'http://localhost:5000';

const getImageUrl = (filename) => {
    if (!filename) return '';

    if (
        filename.startsWith('blob:') ||
        filename.startsWith('http://') ||
        filename.startsWith('https://')
    ) {
        return filename;
    }

    return `${SERVER}/uploads/company-logos/${filename}`;
};

export default function CompanyProfile({ user, token, company, onSuccess }) {
    const [form, setForm] = useState({
        companyName: '',
        email: '',
        phone: '',
        address: '',
        website: '',
        description: ''
    });

    const [logo, setLogo] = useState(null);
    const [preview, setPreview] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const profile = company || user || {};

        setForm({
            companyName: profile.name || profile.companyName || profile.username || '',
            email: profile.email || '',
            phone: profile.phone || '',
            address: profile.address || '',
            website: profile.website || '',
            description: profile.description || ''
        });

        setPreview(profile.logo ? getImageUrl(profile.logo) : '');
    }, [company, user]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    };

    const handleLogoChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setError('');
        setMessage('');

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {
            setError('Please select a JPG, JPEG, PNG, or WEBP image.');
            e.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError('Logo size must be less than 5 MB.');
            e.target.value = '';
            return;
        }

        setLogo(file);
        setPreview(URL.createObjectURL(file));
    };

    const handleRemoveLogo = () => {
        setLogo(null);

        const existingLogo = company?.logo || user?.logo || '';

        setPreview(existingLogo ? getImageUrl(existingLogo) : '');

        const fileInput = document.getElementById('companyLogo');

        if (fileInput) {
            fileInput.value = '';
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError('');
        setMessage('');

        try {
            if (!form.companyName.trim() || !form.email.trim()) {
                throw new Error('Company name and email are required.');
            }

            const formData = new FormData();

            formData.append('companyName', form.companyName.trim());
            formData.append('email', form.email.trim());
            formData.append('phone', form.phone.trim());
            formData.append('address', form.address.trim());
            formData.append('website', form.website.trim());
            formData.append('description', form.description.trim());

            if (logo) {
                formData.append('companyLogo', logo);
            }

            const response = await fetch(`${API}/company/profile`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to update company profile.');
            }

            const updatedCompany = data.company;

            if (updatedCompany?.logo) {
                setPreview(getImageUrl(updatedCompany.logo));
            }

            setLogo(null);

            setMessage(data.message || 'Company profile updated successfully.');

            if (onSuccess && updatedCompany) {
                onSuccess(updatedCompany);
            }

        } catch (err) {
            console.error('Company profile update error:', err);
            setError(err.message || 'Something went wrong.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="companySection companyProfilePage">

            <div className="profilePageHeader">
                <div>
                    <h2>Company Profile</h2>
                    <p>Manage your company information and logo.</p>
                </div>

                <div className="profileHeaderIcon">
                    <Building2 size={25} />
                </div>
            </div>

            <form className="companyProfileForm" onSubmit={handleSubmit}>

                <div className="companyLogoSection">
                    <div className="companyLogoHeading">
                        <h3>Company Logo</h3>
                        <p>Upload your company's official logo.</p>
                    </div>

                    <div className="companyLogoUpload">

                        <div className="companyLogoPreview">
                            {preview ? (
                                <img src={preview} alt="Company Logo" />
                            ) : (
                                <div className="companyLogoPlaceholder">
                                    <ImageIcon size={38} />
                                    <span>No Logo</span>
                                </div>
                            )}
                        </div>

                        <div className="logoUploadDetails">
                            <label
                                htmlFor="companyLogo"
                                className="logoUploadButton"
                            >
                                <Upload size={17} />
                                Upload Logo
                            </label>

                            <input
                                type="file"
                                id="companyLogo"
                                accept=".jpg,.jpeg,.png,.webp"
                                onChange={handleLogoChange}
                                hidden
                            />

                            <span className="logoUploadHint">
                                JPG, JPEG, PNG or WEBP. Maximum 5 MB.
                            </span>

                            {logo && (
                                <div className="selectedLogoName">
                                    <span>{logo.name}</span>

                                    <button
                                        type="button"
                                        onClick={handleRemoveLogo}
                                        title="Remove selected image"
                                    >
                                        <X size={15} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="profileFormDivider"></div>

                <div className="profileFormHeading">
                    <h3>Company Information</h3>
                    <p>Update your company's contact details.</p>
                </div>

                <div className="profileFormGrid">

                    <div className="profileFormGroup">
                        <label htmlFor="companyName">
                            Company Name <span>*</span>
                        </label>

                        <input
                            type="text"
                            id="companyName"
                            name="companyName"
                            placeholder="Enter company name"
                            value={form.companyName}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="profileFormGroup">
                        <label htmlFor="email">
                            Company Email <span>*</span>
                        </label>

                        <input
                            type="email"
                            id="email"
                            name="email"
                            placeholder="Enter company email"
                            value={form.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="profileFormGroup">
                        <label htmlFor="phone">Phone Number</label>

                        <input
                            type="tel"
                            id="phone"
                            name="phone"
                            placeholder="Enter phone number"
                            value={form.phone}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="profileFormGroup">
                        <label htmlFor="address">Company Address</label>

                        <input
                            type="text"
                            id="address"
                            name="address"
                            placeholder="Enter company address"
                            value={form.address}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="profileFormGroup fullWidthField">
                        <label htmlFor="website">Company Website</label>

                        <input
                            type="url"
                            id="website"
                            name="website"
                            placeholder="https://www.example.com"
                            value={form.website}
                            onChange={handleChange}
                        />
                    </div>
                    <div className="profileFormGroup fullWidthField">
                        <label htmlFor="description">Company description</label>
                        <textarea id="description" name="description" value={form.description} onChange={handleChange} rows={4}/>
                    </div>

                </div>

                {message && (
                    <div className="profileMessage successMessage">
                        <CheckCircle size={18} />
                        {message}
                    </div>
                )}

                {error && (
                    <div className="profileMessage errorMessage">
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                <div className="profileFormActions">
                    <button
                        type="submit"
                        className="saveProfileButton"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <Loader2 size={18} className="loadingIcon" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save size={18} />
                                Save Changes
                            </>
                        )}
                    </button>
                </div>

            </form>
        </section>
    );
}
