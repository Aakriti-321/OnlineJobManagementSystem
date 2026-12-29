import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, Globe, MapPin, Search } from 'lucide-react';
import Navbar from './Navbar.jsx';
import './CompaniesPage.css';
const SERVER = 'http://localhost:5000';
const API = `${SERVER}/api`;

const logoUrl = (logo) => {
    if (!logo) return '';
    if (logo.startsWith('http')) return logo;
    if (logo.startsWith('/')) return `${SERVER}${logo}`;
    if (logo.startsWith('uploads/')) return `${SERVER}/${logo}`;
    return `${SERVER}/uploads/company-logos/${logo}`;
};
export default function CompaniesPage() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const [companies, setCompanies] = useState([]);
    const [search, setSearch] = useState(params.get('q') || '');
    const [selected, setSelected] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        fetch(API + '/company', { signal: controller.signal }).then(async r => {
            const data = await r.json();
            if (!r.ok) throw new Error(data.message || 'Could not load companies.');
            return data;
        }).then(data => setCompanies(data.companies || []))
          .catch(err => { if (err.name !== 'AbortError') setError(err.message); })
          .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, []);
    useEffect(() => {
        if (!selected) return;
        const close = e => { if (e.key === 'Escape') setSelected(null); };
        window.addEventListener('keydown', close);
        return () => window.removeEventListener('keydown', close);
    }, [selected]);
    const visible = useMemo(() => companies.filter(c =>
        [c.name, c.address, c.description].filter(Boolean).join(' ').toLowerCase().includes(search.trim().toLowerCase())
    ), [companies, search]);
    const jobsFor = company => navigate('/jobs?company=' + encodeURIComponent(company.company_id));
    return <div className="publicPage"><Navbar/><main className="publicContainer">
        <header className="publicPageHero">
            <h1>Meet the companies.</h1><p>Explore employers and see the opportunities they have available.</p></header>
        <section className="publicToolbar"><label className="publicSearch"><Search size={19}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search company name or location"/></label></section>
        <div className="publicResults"><h2>Companies</h2><span>{loading ? 'Loading…' : visible.length + ' companies'}</span></div>
        {error && <p className="publicAlert" role="alert">{error}</p>}
        {!loading && !error && !visible.length && <div className="publicEmpty">No companies found. Try another search.</div>}
        <div className="publicCardGrid">{visible.map(c => <article className="publicCard" key={c.company_id}>
            <div className="publicCardTop"><span className="publicCardIcon">{logoUrl(c.logo) ? <img src={logoUrl(c.logo)} alt=""/> : <Building2/>}</span><span className="publicPill">Employer</span></div>
            <h3>{c.name}</h3><p className="publicCardDescription">{c.description || 'Explore this company and its available opportunities.'}</p>
            <div className="publicMeta"><span><MapPin size={16}/> {c.address || 'Location not specified'}</span></div>
            <button className="publicCardButton" onClick={() => setSelected(c)}>Company details <ArrowRight size={17}/></button>
        </article>)}</div>
    </main>
    {selected && <div className="publicModalBackdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}>
        <section className="publicModal" role="dialog" aria-modal="true" aria-label="Company details">
            <button className="publicModalClose" aria-label="Close company details" onClick={() => setSelected(null)}>×</button>
            <span className="publicKicker">COMPANY PROFILE</span><h2>{selected.name}</h2>
            <p>{selected.description || 'No company description provided.'}</p>
            <div className="publicMeta"><span><MapPin size={16}/> {selected.address || 'Location not specified'}</span>
                {selected.website && <span><Globe size={16}/> {selected.website}</span>}</div>
            <button className="publicPrimary" onClick={() => jobsFor(selected)}>View company jobs <ArrowRight size={17}/></button>
        </section></div>}
    </div>;
}
