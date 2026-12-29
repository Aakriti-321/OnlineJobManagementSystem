import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import AdminNavbar from './AdminNavbar.jsx';
import './AdminApplications.css';

export default function AdminApplications({ onLogout }) {
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        const controller = new AbortController();
        fetch('http://localhost:5000/api/application/admin/all', {
            headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }, signal: controller.signal
        }).then(async r => {
            const data = await r.json();
            if (!r.ok) throw new Error(data.message || 'Could not load applications.');
            return data;
        }).then(data => setRows(data.applicants || []))
          .catch(e => { if (e.name !== 'AbortError') setError(e.message); })
          .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, []);
    const visible = rows.filter(row => [row.username, row.email, row.role_name, row.company_name]
        .filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase().trim()));
    return <div className="adminApplicationsPage"><AdminNavbar onLogout={onLogout}/>
        <main className="adminApplicationsMain"><h1>Applications</h1><p>Review applications and job seekers who have not applied yet.</p>
            <label className="adminApplicationsSearch"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, email, job or company"/></label>
            {error && <p role="alert">{error}</p>}
            {loading ? <p>Loading applications…</p> : <div className="adminApplicationsTable"><table>
                <thead><tr>{['User name', 'Email', 'Job title', 'Company', 'Applied date', 'Status'].map(v => <th key={v}>{v}</th>)}</tr></thead>
                <tbody>{visible.map(row => <tr key={row.application_id ? 'a' + row.application_id : 'u' + row.user_id}>
                    <td>{row.username}</td><td>{row.email}</td><td>{row.role_name || '—'}</td><td>{row.company_name || '—'}</td>
                    <td>{row.applied_at ? new Date(row.applied_at).toLocaleString() : '—'}</td>
                    <td><span>{row.application_id ? (row.status || 'pending') : 'No applications'}</span></td>
                </tr>)}</tbody>
            </table>{!visible.length && <p>No matching records.</p>}</div>}
        </main></div>;
}
