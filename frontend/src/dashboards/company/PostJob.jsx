
import './PostJob.css';
import React, { useEffect, useState } from 'react';
import { Save, X, PlusCircle } from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
const API = 'http://localhost:5000/api';

// Get today's date using the computer's local date
const getToday = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

// Get the day after a given date
const getNextDay = (date) => {
    if (!date) return getToday();

    const next = new Date(`${date}T00:00:00`);
    next.setDate(next.getDate() + 1);

    const year = next.getFullYear();
    const month = String(next.getMonth() + 1).padStart(2, '0');
    const day = String(next.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

const EMPTY_FORM = {
    roleName: '',
    techStack: '',
    location: '',
    experience: '',
    salary: '',
    salaryType: '/month',
    jobType: '',
    postDate: getToday(),
    deadline: '',
    category: '',
    openings: 1,
    overview: '',
    responsibilities: '',
    jobCriteria: '',
    education: '',
    status: 'active'
};

const toText = value =>
    Array.isArray(value) ? value.join(', ') : value || '';

export default function PostJob({
    token,
    job,
    onSuccess,
    onCancel
}) {
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const isEditing = Boolean(job);

    // Fetch job categories
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await fetch(`${API}/categories`);
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Could not load categories');
                }

                setCategories(data.categories || []);
            } catch (err) {
                setError(err.message);
            }
        };

        fetchCategories();
    }, []);

    // Load existing job when editing
    useEffect(() => {
        if (job) {
            setFormData({
                roleName: job.role_name || '',
                techStack: toText(job.tech_stack),
                location: job.location || '',
                experience: job.experience || '',
                salary: job.salary ?? '',
                salaryType: job.salary_type || '/month',
                jobType: job.job_type || '',
                postDate: job.post_date
                    ? String(job.post_date).slice(0, 10)
                    : getToday(),
                deadline: job.deadline
                    ? String(job.deadline).slice(0, 10)
                    : '',
                category: job.category_id ?? '',
                openings: job.openings ?? 1,
                overview: job.overview || '',
                responsibilities: toText(job.responsibilities),
                jobCriteria: toText(job.job_criteria),
                education: toText(job.education),
                status: job.status || 'active'
            });
        } else {
            setFormData({
                ...EMPTY_FORM,
                postDate: getToday()
            });
        }

        setError('');
    }, [job]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Save job
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
           if (!isEditing && formData.postDate < getToday()) {
    throw new Error('Post date cannot be earlier than today.');
}

if (formData.deadline <= formData.postDate) {
    throw new Error(
        'Deadline must be at least one day after the post date.'
    );
}

            // Automatically mark already expired jobs as closed
            const finalStatus =
                formData.deadline < getToday()
                    ? 'closed'
                    : formData.status;

            const payload = {
                ...formData,
                status: finalStatus,

                salary: formData.salary === ''
                    ? null
                    : Number(formData.salary),

                category: formData.category === ''
                    ? null
                    : Number(formData.category),

                openings: Number(formData.openings),

                techStack: formData.techStack
                    .split(',')
                    .map(item => item.trim())
                    .filter(Boolean),

                responsibilities: formData.responsibilities
                    .split(',')
                    .map(item => item.trim())
                    .filter(Boolean),

                jobCriteria: formData.jobCriteria
                    .split(',')
                    .map(item => item.trim())
                    .filter(Boolean),

                education: formData.education
                    .split(',')
                    .map(item => item.trim())
                    .filter(Boolean)
            };

            const url = isEditing
                ? `${API}/jobs/${job.job_id}`
                : `${API}/jobs`;

            const response = await fetch(url, {
                method: isEditing ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save job.');
            }
toast.success(
    isEditing
        ? 'Job updated successfully!'
        : 'Job posted successfully!'
);

            onSuccess?.();

        } catch (err) {
          setError(err.message || 'Could not save job.');
          toast.error(err.message || 'Something went wrong.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="companySection">
             <ToastContainer
            position="top-right"
            autoClose={3000}
            theme="colored"
            closeOnClick
            pauseOnHover
        />

            <div className="sectionHeader">
                <div>
                    <h2>{isEditing ? 'Edit Job' : 'Post a New Job'}</h2>
                    <p>
                        {isEditing
                            ? 'Update the details of your job vacancy.'
                            : 'Enter the details of your new vacancy.'}
                    </p>
                </div>
            </div>

            {error && (
                <div className="dashboardError" role="alert">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="postJobForm">

                <div className="formGroup">
                    <label>Job Role</label>
                    <input
                        name="roleName"
                        value={formData.roleName}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="formGroup">
                    <label>Category</label>
                    <select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Select Category</option>
                        {categories.map(category => (
                            <option
                                key={category.category_id}
                                value={category.category_id}
                            >
                                {category.category_name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="formGroup">
                    <label>Location </label>
                    <input
                        name="location"
                        value={formData.location}
                        onChange={handleChange}
                       
                        required
                    />
                </div>

                <div className="formGroup">
                    <label>Experience</label>
                    <input
                        name="experience"
                        value={formData.experience}
                        onChange={handleChange}
                       
                    />
                </div>

                <div className="formGroup">
                    <label>Salary</label>
                    <input
                        type="number"
                        name="salary"
                        value={formData.salary}
                        onChange={handleChange}
                        
                        min="0"
                    />
                </div>

                <div className="formGroup">
                    <label>Salary Type</label>
                    <select
                        name="salaryType"
                        value={formData.salaryType}
                        onChange={handleChange}
                    >
                        <option value="/month">Per Month</option>
                        <option value="/year">Per Year</option>
                        <option value="/hour">Per Hour</option>
                    </select>
                </div>

                <div className="formGroup">
                    <label>Job Type</label>
                    <select
                        name="jobType"
                        value={formData.jobType}
                        onChange={handleChange}
                    >
                        <option value="">Select Job Type</option>
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Internship">Internship</option>
                        <option value="Contract">Contract</option>
                    </select>
                </div>

                <div className="formGroup">
                    <label>Number of Openings</label>
                    <input
                        type="number"
                        name="openings"
                        min="1"
                        value={formData.openings}
                        onChange={handleChange}
                    />
                </div>

   <div className="formGroup">
    <label>Post Date</label>
    <input
        type="date"
        name="postDate"
        value={formData.postDate}
        min={isEditing ? undefined : getToday()}
        readOnly={isEditing}
        onChange={handleChange}
        required
    />
</div>
                <div className="formGroup">
                    <label>Application Deadline *</label>
                    <input
                        type="date"
                        name="deadline"
                        value={formData.deadline}
                        min={getNextDay(formData.postDate)}
                        onChange={handleChange}
                        required
                    />
                   
                </div>

                <div className="formGroup">
                    <label>Tech Stack</label>
                    <input
                        name="techStack"
                        value={formData.techStack}
                        onChange={handleChange}
                     
                    
                    />
                </div>

                <div className="formGroup">
                    <label>Education</label>
                    <input
                        name="education"
                        value={formData.education}
                        onChange={handleChange}
                      
                    />
                </div>

                <div className="formGroup">
                    <label>Job Overview</label>
                    <textarea
                        name="overview"
                        value={formData.overview}
                        onChange={handleChange}
                        rows="4"
                    />
                </div>

                <div className="formGroup">
                    <label>Responsibilities</label>
                    <textarea
                        name="responsibilities"
                        value={formData.responsibilities}
                        onChange={handleChange}
                        rows="4"
                    />
                </div>

                <div className="formGroup">
                    <label>Job Criteria </label>
                    <textarea
                        name="jobCriteria"
                        value={formData.jobCriteria}
                        onChange={handleChange}
                        rows="4"
                    />
                </div>

                <div className="formActions">
                    <button
                        type="submit"
                        className="primaryButton"
                        disabled={loading}
                    >
                        {isEditing
                            ? <Save size={17} />
                            : <PlusCircle size={17} />}

                        {loading
                            ? 'Saving...'
                            : isEditing
                                ? 'Update Job'
                                : 'Post Job'}
                    </button>

                    <button
                        type="button"
                        className="secondaryButton"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        <X size={17} />
                        Cancel
                    </button>
                </div>
            </form>
        </section>
    );
}
