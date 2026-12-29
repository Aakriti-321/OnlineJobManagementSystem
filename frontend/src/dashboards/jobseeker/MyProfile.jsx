import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, FileText, LockKeyhole, Save, Upload, UserRound } from 'lucide-react';
import JobseekerNavbar from './JobseekerNavbar.jsx';
import './MyProfile.css';

const API = 'http://localhost:5000/api';
const auth = () => ({ Authorization: 'Bearer ' + localStorage.getItem('token') });
const empty = {
    username: '', email: '', phone: '', date_of_birth: '', gender: 'Prefer not to say',
    address: '', education: '', skills: '', experience: '', preferred_job_type: '', preferred_category_id: ''
};
function formFrom(user) {
    return {
        ...Object.fromEntries(Object.keys(empty).map(key => [key, user[key] ?? ''])),
        date_of_birth: user.date_of_birth ? String(user.date_of_birth).slice(0, 10) : '',
        skills: Array.isArray(user.skills) ? user.skills.join(', ') : user.skills || '',
        preferred_category_id: user.preferred_category_id == null ? '' : String(user.preferred_category_id)
    };
}

export default function MyProfile({ user, onLogout }) {
    const [form, setForm] = useState(empty);
    const [saved, setSaved] = useState(empty);
    const [profile, setProfile] = useState(null);
    const [categories, setCategories] = useState([]);
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);
    const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirm: '' });
    const [changingPassword, setChangingPassword] = useState(false);
    const fileRef = useRef(null);
    const messageRef = useRef(null);
    useEffect(() => {
        if (message) messageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [message]);

    useEffect(() => {
        const controller = new AbortController();
        fetch(API + '/user/profile', { headers: auth(), signal: controller.signal }).then(async r => {
            const data = await r.json();
            if (!r.ok) throw new Error(data.message || 'Could not load profile.');
            return data.user;
        }).then(data => {
            const next = formFrom(data);
            setProfile(data); setForm(next); setSaved(next);
        }).catch(err => { if (err.name !== 'AbortError') setMessage({ error: true, text: err.message }); })
          .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        fetch(API + '/categories', { signal: controller.signal }).then(r => r.json())
            .then(data => setCategories(data.categories || [])).catch(() => {});
        return () => controller.abort();
    }, []);

    function change(e) {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    }
    function chooseFile(e) {
        const next = e.target.files?.[0] || null;
        if (next && (!next.name.toLowerCase().endsWith('.pdf') || next.size > 2 * 1024 * 1024)) {
            setMessage({ error: true, text: 'Choose a PDF resume up to 2 MB.' });
            e.target.value = ''; setFile(null); return;
        }
        setFile(next); setMessage(null);
    }
    async function save(e) {
        e.preventDefault(); setMessage(null); setSaving(true);
        try {
            const body = new FormData();
            for (const key of Object.keys(form)) {
                if (form[key] !== saved[key]) body.append(key, form[key]);
            }
            if (file) body.append('resume', file);
            if (![...body.keys()].length) { setMessage({ text: 'No changes to save.' }); return; }
            const response = await fetch(API + '/user/profile', { method: 'PUT', headers: auth(), body });
            const data = await response.json();
            if (!response.ok) throw new Error(data.fieldErrors ? Object.values(data.fieldErrors).join(' ') : data.message || 'Could not save profile.');
            const next = formFrom(data.user);
            setProfile(data.user); setForm(next); setSaved(next); setFile(null);
            if (fileRef.current) fileRef.current.value = '';
            localStorage.setItem('user', JSON.stringify({
                ...user, username: data.user.username, email: data.user.email,
                preferredJobType: data.user.preferred_job_type,
                preferredCategoryId: data.user.preferred_category_id
            }));
            setMessage({ text: 'Profile saved successfully.' });
        } catch (err) { setMessage({ error: true, text: err.message }); }
        finally { setSaving(false); }
    }
    function reset() {
        setForm(saved); setFile(null); setMessage(null);
        if (fileRef.current) fileRef.current.value = '';
    }
    async function downloadResume() {
        try {
            const r = await fetch(API + '/user/resume/' + profile.id, { headers: auth() });
            if (!r.ok) throw new Error('Could not download resume.');
            const url = URL.createObjectURL(await r.blob());
            const link = document.createElement('a');
            link.href = url; link.download = profile.resume || 'resume.pdf'; link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) { setMessage({ error: true, text: err.message }); }
    }
    async function updatePassword(e) {
        e.preventDefault(); setMessage(null);
        if (password.newPassword !== password.confirm) { setMessage({ error: true, text: 'New passwords do not match.' }); return; }
        setChangingPassword(true);
        try {
            const r = await fetch(API + '/user/password', {
                method: 'PATCH', headers: { ...auth(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword: password.currentPassword, newPassword: password.newPassword })
            });
            const data = await r.json();
            if (!r.ok) throw new Error(data.message || 'Could not change password.');
            setPassword({ currentPassword: '', newPassword: '', confirm: '' });
            setMessage({ text: 'Password changed successfully.' });
        } catch (err) { setMessage({ error: true, text: err.message }); }
        finally { setChangingPassword(false); }
    }
    const field = (name, label, type = 'text', extra = {}) => <label className="profileField" key={name}>
        <span>{label}</span><input type={type} name={name} value={form[name]} onChange={change} {...extra}/>
    </label>;
    return <div className="profilePage">
        <JobseekerNavbar active="profile" user={profile || user} onLogout={onLogout}/>
        <main className="profileMain">
            <header className="profileBanner"><div className="profileAvatar"><UserRound size={34}/></div>
                <div><span>JOB SEEKER WORKSPACE</span><h1>My Profile</h1><p>Keep your details and resume up to date for employers.</p></div></header>
            {message && <div ref={messageRef} className={'profileMessage ' + (message.error ? 'error' : '')} role="status">{!message.error && <CheckCircle2 size={18}/>} {message.text}</div>}
            {loading ? <p>Loading your profile…</p> : profile && <>
                <form onSubmit={save}>
                    <section className="profilePanel"><h2>Personal information</h2><p>Your contact details and basic information.</p>
                        <div className="profileGrid">
                            {field('username', 'Full name', 'text', { required: true, minLength: 2, maxLength: 50 })}
                            {field('email', 'Email address', 'email', { required: true, maxLength: 100 })}
                            {field('phone', 'Phone number', 'tel', { placeholder: '98XXXXXXXX' })}
                            {field('date_of_birth', 'Date of birth', 'date', { max: new Date().toISOString().slice(0, 10) })}
                            <label className="profileField"><span>Gender</span><select name="gender" value={form.gender} onChange={change}>
                                {['Prefer not to say', 'Male', 'Female', 'Other'].map(v => <option key={v}>{v}</option>)}
                            </select></label>
                            {field('address', 'Address', 'text', { maxLength: 500 })}
                        </div>
                    </section>
                    <section className="profilePanel"><h2>Career information</h2><p>These details help match you with relevant jobs.</p>
                        <div className="profileGrid">
                            {field('education', 'Education / qualification', 'text', { maxLength: 500, placeholder: 'e.g. BSc Computer Science' })}
                            {field('experience', 'Experience', 'text', { maxLength: 100, placeholder: 'e.g. 2 years or Fresher' })}
                            <label className="profileField profileWide"><span>Skills</span><textarea name="skills" value={form.skills} onChange={change} placeholder="React, SQL, JavaScript"/>
                                <small>Separate skills with commas.</small></label>
                            <label className="profileField"><span>Preferred job type</span><select name="preferred_job_type" value={form.preferred_job_type} onChange={change}>
                                <option value="">No preference</option>
                                {[...new Set(['Full-time', 'Part-time', 'Internship', 'Contract', form.preferred_job_type].filter(Boolean))].map(v => <option key={v}>{v}</option>)}
                            </select></label>
                            <label className="profileField"><span>Preferred job field</span><select name="preferred_category_id" value={form.preferred_category_id} onChange={change}>
                                <option value="">No preference</option>
                                {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
                            </select></label>
                        </div>
                    </section>
                    <section className="profilePanel"><h2>Resume</h2><p>Upload a PDF up to 2 MB. A resume is required to apply for jobs.</p>
                        {profile.resume && <div className="profileResume"><FileText size={20}/><span>Current resume</span>
                            <button type="button" onClick={downloadResume}><Download size={16}/> Download</button></div>}
                        <label className="profileUpload"><Upload size={23}/><strong>{file ? file.name : 'Choose a PDF resume'}</strong>
                            <span>{file ? 'Selected for upload when you save' : 'PDF format · maximum 2 MB'}</span>
                            <input ref={fileRef} type="file" accept=".pdf,application/pdf" onChange={chooseFile}/></label>
                    </section>
                    <div className="profileActions"><button type="button" onClick={reset} disabled={saving}>Discard changes</button>
                        <button className="profileSave" type="submit" disabled={saving}><Save size={17}/> {saving ? 'Saving…' : 'Save profile'}</button></div>
                </form>
                <form className="profilePanel" onSubmit={updatePassword}><h2><LockKeyhole size={19}/> Change password</h2>
                    <p>Use at least 8 characters and one special character.</p>
                    <div className="profileGrid">{[['currentPassword', 'Current password'], ['newPassword', 'New password'], ['confirm', 'Confirm new password']].map(([key, label]) =>
                        <label className="profileField" key={key}><span>{label}</span><input type="password" required
                            autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'} value={password[key]}
                            onChange={e => setPassword(prev => ({ ...prev, [key]: e.target.value }))}/></label>)}</div>
                    <div className="profileActions"><button className="profileSave" disabled={changingPassword}>{changingPassword ? 'Changing…' : 'Change password'}</button></div>
                </form>
            </>}
        </main>
    </div>;
}
