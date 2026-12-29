import { normalizeSkills } from './jobseekerValidation.js';
import { experienceYears } from './jobRecommendations.js';

const words = value => String(value || '').toLowerCase().trim();

// Use only job related information provided in the profile and vacancy.
export function rankApplicant(applicant, job) {
    const required = normalizeSkills(job.tech_stack);
    const skills = new Set(normalizeSkills(applicant.skills));
    const matched = required.filter(skill => skills.has(skill));
    const components = [];
    if (required.length) components.push({ name: 'skills', weight: 70, value: matched.length / required.length });
    const neededYears = experienceYears(job.experience);
    const actualYears = experienceYears(applicant.experience);
    if (neededYears !== null) components.push({ name: 'experience', weight: 20, value: actualYears === null ? 0 : neededYears === 0 ? 1 : Math.min(1, actualYears / neededYears) });
    const education = (Array.isArray(job.education) ? job.education : [job.education]).map(words).filter(Boolean);
    if (education.length) components.push({ name: 'qualifications', weight: 10, value: education.some(item => words(applicant.education).includes(item)) ? 1 : 0 });
    const weight = components.reduce((sum, item) => sum + item.weight, 0);
    const score = weight ? Math.round(100 * components.reduce((sum, item) => sum + item.weight * item.value, 0) / weight) : null;
    return { ...applicant, match_score: score,
        match_components: Object.fromEntries(components.map(({ name, value }) => [name, Math.round(value * 100)])),
        matched_skills: matched, missing_skills: required.filter(skill => !skills.has(skill)) };
}
