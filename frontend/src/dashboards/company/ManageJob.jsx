
import React, { useState } from 'react';
import { Briefcase, MapPin, Edit, Trash2, Plus } from 'lucide-react';
import './ManageJob.css';

export default function ManageJobs({ jobs = [], onEdit, onAdd, token, onChanged }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function remove(job) {
    if (!window.confirm('Delete this job? Jobs with applications must be closed instead.')) return;
    setBusy(true); setError('');
    try {
      const r = await fetch('http://localhost:5000/api/jobs/' + job.job_id, {
        method: 'DELETE', headers: { Authorization: 'Bearer ' + token }
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message || 'Could not delete job.');
      await onChanged?.();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function close(job) {
    if (!window.confirm('Close this job to new applications?')) return;
    setBusy(true); setError('');
    try {
      const r = await fetch('http://localhost:5000/api/jobs/close/' + job.job_id, {
        method: 'PATCH', headers: { Authorization: 'Bearer ' + token }
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message || 'Could not close job.');
      await onChanged?.();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return (
    <section className="companySection manageJobsPage">
      <div className="sectionHeader">
        <div>
          <h2>Manage Your Jobs</h2>
          <p>View and edit vacancies published by your company.</p>
        </div>
        <button className="secondaryButton" onClick={onAdd}><Plus size={16}/> Post a job</button>
      </div>
      {error && <p role="alert">{error}</p>}

      {jobs.length === 0 ? (
        <div className="emptyState">
          <Briefcase size={35} />
          <h3>No jobs available</h3>
          <p>You haven't posted any jobs yet.</p>
        </div>
      ) : (
        <div className="companyJobList">
          {jobs.map(job => (
            <article className="companyJobCard manageJobCard" key={job.job_id}>
              <div className="jobCardInfo">
                <h3>{job.role_name}</h3>

                <p>
                  <MapPin size={15} />
                  {job.location || 'Location not specified'}
                </p>

                <p>Salary: {job.salary ?? 'Not specified'}</p>
                <p>Applicants: {job.applicant_count ?? 0}</p>
              </div>

              <div className="manageJobActions">
                <span className="jobStatus">
                  {job.status || 'Active'}
                </span>

                <button
                  type="button"
                  className="secondaryButton"
                  onClick={() => onEdit(job)}
                >
                  <Edit size={16} />
                  Edit Job
                </button>
                <button type="button" className="secondaryButton" disabled={busy} onClick={() => remove(job)}>
                  <Trash2 size={16}/> Delete
                </button>
                {job.status === 'active' && <button type="button" className="secondaryButton" disabled={busy} onClick={() => close(job)}>Close job</button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
