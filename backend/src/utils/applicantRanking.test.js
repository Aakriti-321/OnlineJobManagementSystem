import test from 'node:test';
import assert from 'node:assert/strict';
import { rankApplicant } from './applicantRanking.js';

test('ranking combines skills, experience and qualifications', () => {
    const job = { tech_stack: ['React', 'SQL'], experience: '4 years', education: ['Computer Science'] };
    const candidate = { skills: ['React'], experience: '2 years', education: 'BSc Computer Science' };
    const result = rankApplicant(candidate, job);
    assert.equal(result.match_score, 55);
    assert.deepEqual(result.match_components, { skills: 50, experience: 50, qualifications: 100 });
    assert.deepEqual(result.missing_skills, ['sql']);
});

test('ranking reports unavailable score when requirements are absent', () => {
    assert.equal(rankApplicant({}, {}).match_score, null);
});
