import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './AuthPage.css';

const API = 'http://localhost:5000/api/auth';

const HOME_BY_ROLE = {
    admin: '/admin',
    company: '/company',
    user: '/dashboard'
};

const EMPTY_FORM = {
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
    website: '',
    gender: 'Prefer not to say'
};

const ICON_PATHS = {
    user: 'M20 21a8 8 0 0 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
    mail: 'M3 5h18v14H3zM3 7l9 6 9-6',
    phone: 'M7 2h10v20H7zM11 18h2',
    pin: 'M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20',
    lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4'
};

function Icon({ name }) {
    return (
        <svg
            className="inputIcon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={ICON_PATHS[name]} />
        </svg>
    );
}

export default function AuthPage({ initialLogin = true }) {
    const navigate = useNavigate();

    const [isLogin, setIsLogin] = useState(initialLogin);
    const [role, setRole] = useState('user');
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);

    // Redirect already logged-in users
    useEffect(() => {
        const token = localStorage.getItem('token');
        const savedUser = localStorage.getItem('user');

        if (!token || !savedUser) return;

        try {
            const home = HOME_BY_ROLE[JSON.parse(savedUser)?.role];

            if (home) {
                navigate(home, { replace: true });
                return;
            }
        } catch {
            
        }

        localStorage.removeItem('user');
        localStorage.removeItem('token');
    }, [navigate]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
    };
    const switchMode = (login) => {
        if (loading || login === isLogin) return;

        setIsLogin(login);
        setFormData((previous) => ({
            ...previous,
            password: '',
            confirmPassword: ''
        }));
    };

    const getValidationError = () => {
        const { username, email, password, confirmPassword, phone, address, website } = formData;

        if (!email.trim() || !password) {
            return 'Please enter your email and password.';
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return 'Please enter a valid email address.';
        }

        if (isLogin) return null;

        if (!username.trim()) {
            return role === 'company'
                ? 'Please enter your company name.'
                : 'Please enter your full name.';
        }

        if ((username.match(/\d/g) || []).length > 3) {
            return 'Name cannot contain more than 3 numbers.';
        }

        if (!/^(98|97)\d{8}$/.test(phone.trim())) {
            return 'Enter a 10-digit phone number starting with 98 or 97.';
        }

        if (address.trim().length < 3) {
            return 'Please enter your address or location.';
        }

        if (role === 'company' && website.trim()) {
            try {
                const { protocol } = new URL(website.trim());

                if (!['http:', 'https:'].includes(protocol)) {
                    return 'Enter a valid company website.';
                }
            } catch {
                return 'Enter a valid company website.';
            }
        }

        if (password.length < 8 || !/[^A-Za-z0-9\s]/.test(password)) {
            return 'Password must contain at least 8 characters and one special character.';
        }

        if (password !== confirmPassword) {
            return 'Passwords do not match.';
        }

        return null;
    };

    const submit = async (event) => {
        event.preventDefault();

        const validationError = getValidationError();

        if (validationError) {
            toast.error(validationError);
            return;
        }

        setLoading(true);

        try {
            const email = formData.email.trim();
            const name = formData.username.trim();

            const payload = isLogin
                ? { email, password: formData.password }
                : {
                    username: name,
                    email,
                    password: formData.password,
                    phone: formData.phone.trim(),
                    address: formData.address.trim(),
                    ...(role === 'user' && {
    gender: formData.gender
}),
                    ...(role === 'company' && {
                        companyName: name,
                        website: formData.website.trim()
                    })
                };

            const response = await fetch(`${API}${isLogin ? '/login' : '/register'}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

           
            const data = await response.json().catch(() => null);

            if (!response.ok || !data || data.success === false) {
                throw new Error(data?.message || `Request failed (status ${response.status}).`);
            }

            if (isLogin) {
                const home = HOME_BY_ROLE[data.user?.role];

                if (!data.token || !home) {
                    throw new Error('Invalid login response from server.');
                }

                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                localStorage.removeItem('savedJobs');

                toast.success('Login successful!');
                navigate(home, { replace: true });
            } else {
                toast.success('Registration successful! Please log in.');
                setIsLogin(true);
                setFormData({ ...EMPTY_FORM, email });
            }
        } catch (error) {
            console.error('Authentication error:', error);

        
            toast.error(
                error instanceof TypeError
                    ? 'Unable to connect to the server.'
                    : error.message
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`loginPage${isLogin ? '' : ' registerPage'}`}>
            <ToastContainer position="top-right" autoClose={3000} />

            <div className="loginCard">
                <div>
                    <h1>{isLogin ? 'LOGIN' : 'Create Account'}</h1>
                    <p className="loginSubtitle">{isLogin ? '' : ''}</p>
                </div>

                {!isLogin && (
                    <div className="registerOptions loginFormGroup">
                        {[['user', 'Job Seeker'], ['company', 'Company']].map(([value, text]) => (
                            <button
                                key={value}
                                type="button"
                                className={role === value ? 'active' : ''}
                                aria-pressed={role === value}
                                onClick={() => setRole(value)}
                            >
                                {text}
                            </button>
                        ))}
                    </div>
                )}

                <form onSubmit={submit}>
                    {!isLogin && (
                        <div className="loginFormGroup">
                            <label htmlFor="username">{role === 'company' ? 'Company Name' : 'Full Name'}</label>
                            <div className="inputIconWrapper">
                                <Icon name="user" />
                                <input
                                    id="username"
                                    type="text"
                                    name="username"
                                    placeholder={role === 'company' ? 'Enter company name' : 'Enter your full name'}
                                    autoComplete={role === 'company' ? 'organization' : 'name'}
                                    value={formData.username}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <div className="loginFormGroup">
                        <label htmlFor="email">Email Address</label>
                        <div className="inputIconWrapper">
                            <Icon name="mail" />
                            <input
                                id="email"
                                type="email"
                                name="email"
                                placeholder="Enter your email"
                                autoComplete="email"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    {!isLogin && (
                        <>
                            <div className="loginFormGroup">
                                <label htmlFor="phone">Phone Number</label>
                                <div className="inputIconWrapper">
                                    <Icon name="phone" />
                                    <input
                                        id="phone"
                                        type="tel"
                                        name="phone"
                                        placeholder="Enter your Phone number"
                                        autoComplete="tel-national"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        maxLength={10}
                                        inputMode="numeric"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="loginFormGroup">
                                <label htmlFor="address">{role === 'company' ? 'Company Location' : 'Address'}</label>
                                <div className="inputIconWrapper">
                                    <Icon name="pin" />
                                    <input
                                        id="address"
                                        type="text"
                                        name="address"
                                        placeholder="Enter your address "
                                        autoComplete="street-address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            {role === 'company' && (
                                <div className="loginFormGroup">
                                    <label htmlFor="website">Company Website</label>
                                    <div className="inputIconWrapper">
                                        <Icon name="globe" />
                                        <input
                                            id="website"
                                            type="url"
                                            name="website"
                                            placeholder=" Enter Companys website"
                                            autoComplete="url"
                                            value={formData.website}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
                            )}
                            {role === 'user' && <div className="registrationProfileFields">
                                
                                <label>Gender<select name="gender" value={formData.gender} onChange={handleChange}>
                                    {['Prefer not to say', 'Male', 'Female', 'Other'].map(value => <option key={value}>{value}</option>)}
                                </select></label>
                               
                            </div>}
                        </>
                    )}

                    <div className="loginFormGroup">
                        <label htmlFor="password">Password</label>
                        <div className="inputIconWrapper">
                            <Icon name="lock" />
                            <input
                                id="password"
                                type="password"
                                name="password"
                                placeholder="Enter your password"
                                autoComplete={isLogin ? 'current-password' : 'new-password'}
                                value={formData.password}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    {!isLogin && (
                        <div className="loginFormGroup">
                            <label htmlFor="confirmPassword">Confirm Password</label>
                            <div className="inputIconWrapper">
                                <Icon name="lock" />
                                <input
                                    id="confirmPassword"
                                    type="password"
                                    name="confirmPassword"
                                    placeholder="Confirm your password"
                                    autoComplete="new-password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <button type="submit" className="loginSubmitButton" disabled={loading}>
                        {loading ? 'Please wait...' : isLogin ? 'Login' : 'Create Account'}
                    </button>
                </form>

                <div className="authLinks">
                    <span>{isLogin ? "Don't have an account?" : 'Already have an account?'}</span>
                    <button type="button" onClick={() => switchMode(!isLogin)}>
                        {isLogin ? 'Register here' : 'Login here'}
                    </button>
                </div>
            </div>
        </div>
    );
}
