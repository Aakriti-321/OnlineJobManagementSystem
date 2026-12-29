// Run only against a local PostgreSQL instance using TEST_DATABASE_URL.
// The script creates and removes its own uniquely named schema.
import pg from 'pg';
import bcrypt from 'bcrypt';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';

const url = new URL(process.env.TEST_DATABASE_URL || 'postgres://invalid');
if (!['localhost', '127.0.0.1'].includes(url.hostname) || !process.env.TEST_DATABASE_URL) {
    throw new Error('Set TEST_DATABASE_URL to a local PostgreSQL database.');
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schema = 'portal_flow_' + randomUUID().replaceAll('-', '');
const pool = new pg.Pool({ connectionString: url.href });
const client = await pool.connect();
let server, workdir, created = false;
const port = await new Promise(resolve => {
    const socket = net.createServer();
    socket.listen(0, '127.0.0.1', () => { const p = socket.address().port; socket.close(() => resolve(p)); });
});
const base = 'http://127.0.0.1:' + port + '/api';
let logs = '';
async function request(route, { method = 'GET', token, body, expected = 200 } = {}) {
    const headers = token ? { Authorization: 'Bearer ' + token } : {};
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + route, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
    const data = await response.json();
    assert.equal(response.status, expected, method + ' ' + route + ': ' + JSON.stringify(data));
    return data;
}
const pass = 'TestPassword!23';
async function login(email) {
    return (await request('/auth/login', { method: 'POST', body: { email, password: pass } })).token;
}
async function register(body) { return request('/auth/register', { method: 'POST', body, expected: 201 }); }
try {
    await client.query('CREATE SCHEMA ' + schema); created = true;
    await client.query('SET search_path TO ' + schema);
    await client.query(await readFile(path.join(root, 'test-fixtures/role-flow.sql'), 'utf8'));
    await client.query(await readFile(path.join(root, 'db/migrations/002_application_tracking.sql'), 'utf8'));
    await client.query("INSERT INTO users(username,email,password,role) VALUES ('Admin','admin@example.test',$1,'admin')", [await bcrypt.hash(pass, 10)]);
    workdir = await mkdtemp(path.join(tmpdir(), 'portal-flow-files-'));
    server = spawn(process.execPath, [path.join(root, 'src/index.js')], {
        cwd: workdir, env: {
            ...process.env, PORT: String(port), JWT_SECRET: randomUUID(),
            DB_HOST: url.hostname, DB_PORT: url.port || '5432', DB_USER: decodeURIComponent(url.username),
            DB_PASSWORD: decodeURIComponent(url.password), DB_DATABASE: decodeURIComponent(url.pathname.slice(1)),
            PGOPTIONS: '-c search_path=' + schema
        }, stdio: ['ignore', 'pipe', 'pipe']
    });
    server.stdout.on('data', data => { logs += data; });
    server.stderr.on('data', data => { logs += data; });
    let ready = false;
    for (let i = 0; i < 100; i++) {
        try { const r = await fetch(base + '/categories'); if (r.ok) { ready = true; break; } } catch {}
        if (server.exitCode !== null) break;
        await new Promise(resolve => setTimeout(resolve, 150));
    }
    assert.ok(ready, 'Server did not start: ' + logs);
    await register({ role: 'company', username: 'Acme', companyName: 'Acme', email: 'company@example.test', password: pass });
    await register({ role: 'company', username: 'OtherCo', companyName: 'OtherCo', email: 'otherco@example.test', password: pass });
    const seeker = { role: 'user', password: pass, phone: '9812345678', address: 'Kathmandu', dateOfBirth: '2000-01-01',
        gender: 'Prefer not to say', education: 'Computer Science', skills: ['React', 'SQL'], experience: '4 years' };
    const first = await register({ ...seeker, username: 'Akkriti', email: 'akkriti@example.test' });
    await register({ ...seeker, username: 'Second', email: 'second@example.test', skills: ['Python'], experience: '1 year' });
    await register({ ...seeker, username: 'NoApplications', email: 'none@example.test' });
    const company = await login('company@example.test'), other = await login('otherco@example.test');
    const a = await login('akkriti@example.test'), b = await login('second@example.test'), admin = await login('admin@example.test');
    await request('/application/admin/all', { token: a, expected: 403 });
    const date = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    const payload = { roleName: 'Frontend Engineer', techStack: ['React', 'SQL'], experience: '4 years',
        education: ['Computer Science'], jobType: 'Full-time', postDate: date(1), deadline: date(10),
        salary: null, category: null, openings: 1, status: 'active', responsibilities: [], jobCriteria: [] };
    const job = (await request('/jobs', { method: 'POST', token: company, body: payload, expected: 201 })).job;
    await request('/company/profile', { method: 'PUT', token: company, body: { companyName: 'Acme', email: 'company@example.test', website: 'https://example.test', description: 'Test company' } });
    await request('/jobs/' + job.job_id, { method: 'PUT', token: company, body: { ...payload, roleName: 'React Engineer' } });
    await request('/jobs/' + job.job_id, { method: 'PUT', token: other, body: payload, expected: 404 });
    for (const token of [a, b]) {
        const form = new FormData(); form.append('resume', new Blob(['%PDF-1.4\nTest resume'], { type: 'application/pdf' }), 'resume.pdf');
        await request('/user/profile', { method: 'PUT', token, body: form });
        await request('/application/apply/' + job.job_id, { method: 'POST', token, expected: 201 });
    }
    await request('/savedjobs/job/' + job.job_id, { method: 'PUT', token: a });
    assert.equal((await request('/savedjobs', { token: b })).savedJobs.length, 0);
    const aAgain = await login('akkriti@example.test');
    assert.equal((await request('/savedjobs', { token: aAgain })).savedJobs.length, 1);
    await request('/savedjobs/job/' + job.job_id, { method: 'DELETE', token: b });
    assert.equal((await request('/savedjobs', { token: aAgain })).savedJobs.length, 1);
    await request('/application/company/' + job.job_id + '/applicants', { token: other, expected: 404 });
    const applicants = (await request('/application/company/' + job.job_id + '/applicants', { token: company })).applicants;
    assert.equal(applicants[0].user_id, first.user.id);
    assert.ok(applicants[0].match_score > applicants[1].match_score);
    const application = applicants[0].application_id;
    await request('/application/company/' + application + '/status', { method: 'PATCH', token: other, body: { status: 'rejected' }, expected: 404 });
    await request('/application/company/' + application + '/status', { method: 'PATCH', token: company, body: { status: 'shortlisted' } });
    assert.equal((await request('/application/user', { token: a })).applications[0].application_status, 'shortlisted');
    const adminRows = (await request('/application/admin/all', { token: admin })).applicants;
    assert.ok(adminRows.some(r => r.application_id === application && r.status === 'shortlisted'));
    assert.ok(adminRows.some(r => r.username === 'NoApplications' && r.application_id === null));
    const stored = await client.query('SELECT match_score, status FROM applications WHERE application_id = $1', [application]);
    assert.equal(stored.rows[0].status, 'shortlisted'); assert.equal(stored.rows[0].match_score, applicants[0].match_score);
    const resume = await fetch(base + '/user/resume/' + first.user.id, { headers: { Authorization: 'Bearer ' + company } });
    assert.equal(resume.status, 200); await resume.arrayBuffer();
    const denied = await fetch(base + '/user/resume/' + first.user.id, { headers: { Authorization: 'Bearer ' + other } });
    assert.equal(denied.status, 404);
    await request('/application/company/' + application + '/status', { method: 'PATCH', token: company, body: { status: 'rejected' } });
    assert.equal((await request('/application/user', { token: a })).applications[0].application_status, 'rejected');
    await request('/jobs/' + job.job_id, { method: 'DELETE', token: company, expected: 409 });
    const disposable = (await request('/jobs', { method: 'POST', token: company, body: { ...payload, roleName: 'Draft' }, expected: 201 })).job;
    await request('/jobs/' + disposable.job_id, { method: 'DELETE', token: company });
    console.log('Role flow passed: registration, login, profile, jobs, resume, ranking, statuses, admin and saved-job isolation.');
} finally {
    if (server && server.exitCode === null) {
        server.kill();
        await new Promise(resolve => server.once('exit', resolve));
    }
    if (created) await client.query('DROP SCHEMA ' + schema + ' CASCADE');
    client.release(); await pool.end();
    if (workdir) await rm(workdir, { recursive: true, force: true });
}
