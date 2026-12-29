import test from 'node:test';
import assert from 'node:assert/strict';
import { recommendJobs, scoreJobMatch, cosineSimilarity } from './jobRecommendations.js';

const user = {
    skills: ['react', 'postgresql'],
    preferred_job_type: 'Full-time',
    preferred_category_id: 1
};

test('job recommendations use cosine similarity for shared features', () => {
    const { matchScore, matchedSkills } = scoreJobMatch(user, {
        tech_stack: ['React', 'Node.js'],
        category_id: 1,
        job_type: 'full-time'
    });

    assert.equal(matchScore, Math.round(100 * (9 + 4 + 2.25) / (18 + 4 + 2.25)));
    assert.deepEqual(matchedSkills, ['react']);
});

test('cosine similarity handles empty and identical vectors', () => {
    assert.equal(cosineSimilarity(new Map(), new Map([['x', 1]])), 0);
    const vector = new Map([['x', 3], ['y', 4]]);
    assert.equal(cosineSimilarity(vector, vector), 1);
});

test('skill recommendations exclude jobs with no shared skills', () => {
    const results = recommendJobs([
        { job_id: 1, tech_stack: ['Python'], category_id: 1 },
        { job_id: 2, tech_stack: ['React'] }
    ], user, { skillsOnly: true });
    assert.deepEqual(results.map(job => job.job_id), [2]);
    assert.deepEqual(results[0].matched_skills, ['react']);
    assert.deepEqual(recommendJobs(results, { skills: [] }, { skillsOnly: true }), []);
});

test('recommendations are ordered with merge sort and omit zero-match jobs', () => {
    const jobs = recommendJobs([
        { job_id: 1, tech_stack: ['React'], category_id: 2, job_type: 'Contract' },
        { job_id: 2, tech_stack: ['React', 'PostgreSQL'], category_id: 1, job_type: 'Full-time' },
        { job_id: 3, tech_stack: ['Design'], category_id: 4, job_type: 'Internship' }
    ], user);

    assert.deepEqual(jobs.map(job => job.job_id), [2, 1]);
    assert.deepEqual(jobs[0].matched_skills, ['react', 'postgresql']);
});
