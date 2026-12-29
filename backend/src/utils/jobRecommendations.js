import { mergeSort } from './mergesort.js';
import { normalizeSkills } from './jobseekerValidation.js';

const text = value => String(value ?? '').trim().toLowerCase();
const tokens = value => (Array.isArray(value) ? value.join(' ') : text(value))
    .toLowerCase().match(/[a-z0-9+#.]+/g) || [];

export function experienceYears(value) {
    const input = text(value);
    const match = input.match(/(\d+(?:\.\d+)?)\s*(?:\+\s*)?(?:years?|yrs?)/);
    return match ? Number(match[1]) : /^(fresher|entry.level|no experience)$/.test(input) ? 0 : null;
}

// Shared feature names put profiles and vacancies in the same vector space.
function vector(skills, education, experience, category, jobType) {
    const features = new Map();
    normalizeSkills(skills).forEach(skill => features.set('skill:' + skill, 3));
    new Set(tokens(education)).forEach(word => features.set('education:' + word, 1.5));
    const years = experienceYears(experience);
    if (years !== null) {
        features.set('experience:known', 1);
        for (let n = 1; n <= Math.min(10, Math.floor(years)); n++) features.set('experience:' + n, 1);
    }
    if (category != null && category !== '') features.set('category:' + text(category), 2);
    if (text(jobType)) features.set('type:' + text(jobType), 1.5);
    return features;
}

export function cosineSimilarity(a, b) {
    let dot = 0, aSquared = 0, bSquared = 0;
    for (const [key, value] of a) {
        dot += value * (b.get(key) || 0);
        aSquared += value * value;
    }
    for (const value of b.values()) bSquared += value * value;
    return aSquared && bSquared ? dot / Math.sqrt(aSquared * bSquared) : 0;
}

export function scoreJobMatch(user, job) {
    const profile = vector(user.skills, user.education, user.experience, user.preferred_category_id, user.preferred_job_type);
    const vacancy = vector(job.tech_stack, job.education, job.experience, job.category_id, job.job_type);
    const userSkills = new Set(normalizeSkills(user.skills));
    const matchedSkills = normalizeSkills(job.tech_stack).filter(skill => userSkills.has(skill));
    return { matchScore: Math.round(100 * cosineSimilarity(profile, vacancy)), matchedSkills };
}

export function recommendJobs(jobs, user, { skillsOnly = false } = {}) {
    if (skillsOnly) {
        const profileSkills = normalizeSkills(user.skills);
        const profileVector = new Map(profileSkills.map(skill => [skill, 1]));
        return mergeSort(jobs.map(job => {
            const required = normalizeSkills(job.tech_stack);
            const jobVector = new Map(required.map(skill => [skill, 1]));
            return { ...job, match_score: Math.round(100 * cosineSimilarity(profileVector, jobVector)),
                matched_skills: required.filter(skill => profileVector.has(skill)) };
        }).filter(job => job.matched_skills.length > 0), 'match_score', 'desc');
    }
    const ranked = jobs.map(job => {
        const { matchScore, matchedSkills } = scoreJobMatch(user, job);
        return { ...job, match_score: matchScore, matched_skills: matchedSkills };
    }).filter(job => job.match_score > 0);
    return mergeSort(ranked, 'match_score', 'desc');
}
