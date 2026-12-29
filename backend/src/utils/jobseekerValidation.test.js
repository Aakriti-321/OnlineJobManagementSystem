import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSkills, validateJobseekerRegistration } from './jobseekerValidation.js';

const validRegistration = {
    username: 'Aakriti Sharma',
    email: 'aakriti@example.com',
    phone: '9812345678',
    password: 'secure-pass1!',
    dateOfBirth: '2000-01-15',
    gender: 'Prefer not to say',
    address: 'Kathmandu, Nepal',
    education: 'Bachelor of Information Technology',
    skills: ['React', 'PostgreSQL'],
    experience: '2 years'
};

test('jobseeker registration accepts valid required fields', () => {
    assert.deepEqual(validateJobseekerRegistration(validRegistration), {});
});

test('jobseeker registration reports each invalid field', () => {
    const errors = validateJobseekerRegistration({
        ...validRegistration,
        username: '',
        email: 'not-an-email',
        phone: '123',
        password: 'weak',
        dateOfBirth: '2999-01-01',
        gender: 'unknown',
        address: '',
        education: '',
        skills: [],
        experience: ''
    });

    assert.deepEqual(
        Object.keys(errors).sort(),
        ['address', 'dateOfBirth', 'education', 'email', 'experience', 'gender', 'password', 'phone', 'skills', 'username']
    );
});

test('skills are normalized and deduplicated', () => {
    assert.deepEqual(normalizeSkills(' React, SQL, react ,, '), ['react', 'sql']);
});

test('jobseeker passwords longer than bcrypt supports are rejected', () => {
    const errors = validateJobseekerRegistration({
        ...validRegistration,
        password: `${'a'.repeat(72)}!`
    });

    assert.ok(errors.password);
});
