const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^(98|97)\d{8}$/;
const GENDERS = new Set(['Male', 'Female', 'Other', 'Prefer not to say']);

export function normalizeSkills(value) {
    let skills = value;
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            skills = Array.isArray(parsed) ? parsed : value.split(',');
        } catch {
            skills = value.split(',');
        }
    }
    if (!Array.isArray(skills)) skills = [];

    return [...new Set(
        skills
            .map(skill => String(skill).trim().toLowerCase())
            .filter(Boolean)
    )];
}

export function validateJobseekerRegistration(input) {
    const errors = {};
    const name = String(input.username || '').trim();
    const email = String(input.email || '').trim();
    const phone = String(input.phone || '').trim();
    const password = String(input.password || '');
    const birthDate = String(input.dateOfBirth || '');
    const gender = String(input.gender || '');
    const address = String(input.address || '').trim();
    const education = String(input.education || '').trim();
    const experience = String(input.experience || '').trim();
    const skills = normalizeSkills(input.skills);

    if (name.length < 2 || name.length > 50) {
        errors.username = 'Enter your full name (2–50 characters).';
    } else if ((name.match(/\d/g) || []).length > 3) {
        errors.username = 'Your name cannot contain more than 3 numbers.';
    }

    if (!EMAIL_PATTERN.test(email) || email.length > 100) {
        errors.email = 'Enter a valid email address (maximum 100 characters).';
    }

    if (!PHONE_PATTERN.test(phone)) {
        errors.phone = 'Enter a 10-digit Nepal mobile number starting with 98 or 97.';
    }

    if (password.length < 8 || !/[^A-Za-z0-9]/.test(password) || Buffer.byteLength(password, 'utf8') > 72) {
        errors.password = 'Use at least 8 characters, one special character, and no more than 72 bytes.';
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)
        || Number.isNaN(Date.parse(`${birthDate}T00:00:00Z`))
        || new Date(`${birthDate}T00:00:00Z`).toISOString().slice(0, 10) !== birthDate
        || birthDate > new Date().toISOString().slice(0, 10)) {
        errors.dateOfBirth = 'Enter a valid date of birth that is not in the future.';
    }

    if (!GENDERS.has(gender)) {
        errors.gender = 'Choose a gender option.';
    }

    if (address.length < 3 || address.length > 500) {
        errors.address = 'Enter an address (3–500 characters).';
    }

    if (education.length < 2 || education.length > 500) {
        errors.education = 'Enter your education (2–500 characters).';
    }

    if (skills.length === 0 || skills.some(skill => skill.length > 60)) {
        errors.skills = 'Enter at least one skill; each skill must be 60 characters or fewer.';
    }

    if (experience.length === 0 || experience.length > 100) {
        errors.experience = 'Enter your experience (up to 100 characters; use “Fresher” if applicable).';
    }

    return errors;
}
