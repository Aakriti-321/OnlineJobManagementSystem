
import pool from "../db/db.js";
import { mergeSort } from "../utils/mergesort.js";
import { recommendJobs } from "../utils/jobRecommendations.js";
import { normalizeSkills } from "../utils/jobseekerValidation.js";
import { closeExpiredJobs } from "../utils/jobDeadline.js";

// =====================================================
// HELPER FUNCTIONS
// =====================================================

const parseArray = (value, fieldName = "array") => {
    if (value === undefined || value === null || value === "") {
        return [];
    }

    if (Array.isArray(value)) {
        return value;
    }

    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);

            if (Array.isArray(parsed)) {
                return parsed;
            }
        } catch {
            // Invalid JSON
        }
    }

    throw new Error(`Invalid ${fieldName} data. Expected a JSON array.`);
};

const getCompany = async (userId) => {
    const result = await pool.query(
        `SELECT company_id, name, logo
         FROM companies
         WHERE user_id = $1`,
        [userId]
    );

    return result.rows[0] || null;
};

// =====================================================
// RECOMMENDED JOBS
// =====================================================

export const getRecommendedJobs = async (req, res) => {
    try {
        await closeExpiredJobs();

        const userResult = await pool.query(
            `SELECT skills, education, experience, preferred_job_type, preferred_category_id
             FROM users
             WHERE id = $1 AND role = 'user'`,
            [req.user.id]
        );

        if (!userResult.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Jobseeker profile not found."
            });
        }

        const jobsResult = await pool.query(
            `SELECT j.*
             FROM jobs j
             WHERE j.status = 'active'
               AND (j.deadline IS NULL OR j.deadline >= CURRENT_DATE)
               AND NOT EXISTS (
                   SELECT 1
                   FROM applications a
                   WHERE a.job_id = j.job_id
                     AND a.user_id = $1
               )`,
            [req.user.id]
        );

        const skillsOnly = req.query.focus === 'skills';
        const jobs = recommendJobs(
            jobsResult.rows,
            userResult.rows[0],
            { skillsOnly }
        );

        return res.status(200).json({
            success: true,
            count: jobs.length,
            hasSkills: normalizeSkills(userResult.rows[0].skills).length > 0,
            jobs
        });

    } catch (error) {
        console.error("Get recommended jobs error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not load matching jobs."
        });
    }
};

// =====================================================
// GET ALL JOBS FOR JOB SEEKERS
// =====================================================

export const getAllJobs = async (req, res) => {
    try {
        await closeExpiredJobs();

        const {
            roleName,
            companyName,
            location,
            category,
            jobType,
            experience,
            minSalary,
            maxSalary,
            search,
            sortBy,
            order = "desc"
        } = req.query;

        let query = `
            SELECT *
            FROM jobs
            WHERE status = 'active'
              AND (deadline IS NULL OR deadline >= CURRENT_DATE)
        `;

        const values = [];

        // General search
        if (search) {
            values.push(`%${search}%`);

            query += `
                AND (
                    role_name ILIKE $${values.length}
                    OR company_name ILIKE $${values.length}
                    OR array_to_string(tech_stack, ',') ILIKE $${values.length}
                    OR location ILIKE $${values.length}
                )
            `;
        }

        // Job title
        if (roleName) {
            values.push(`%${roleName}%`);
            query += ` AND role_name ILIKE $${values.length}`;
        }

        // Company
        if (companyName) {
            values.push(`%${companyName}%`);
            query += ` AND company_name ILIKE $${values.length}`;
        }

        // Location
        if (location) {
            values.push(`%${location}%`);
            query += ` AND location ILIKE $${values.length}`;
        }

        // Experience
        if (experience) {
            values.push(`%${experience}%`);
            query += ` AND experience ILIKE $${values.length}`;
        }

        // Category
        if (category) {
            const categories = String(category)
                .split(",")
                .map(Number);

            if (categories.some(id => !Number.isInteger(id) || id <= 0)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID"
                });
            }

            values.push(categories);

            query += `
                AND category_id = ANY($${values.length}::INTEGER[])
            `;
        }

        // Job type
        if (jobType) {
            const types = String(jobType)
                .split(",")
                .map(type => type.trim().toLowerCase())
                .filter(Boolean);

            if (!types.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid job type"
                });
            }

            values.push(types);

            query += `
                AND LOWER(job_type) = ANY($${values.length}::TEXT[])
            `;
        }

        // Minimum salary
        if (minSalary !== undefined && minSalary !== "") {
            const min = Number(minSalary);

            if (!Number.isFinite(min) || min < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid minimum salary"
                });
            }

            values.push(min);
            query += ` AND salary >= $${values.length}`;
        }

        // Maximum salary
        if (maxSalary !== undefined && maxSalary !== "") {
            const max = Number(maxSalary);

            if (!Number.isFinite(max) || max < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid maximum salary"
                });
            }

            values.push(max);
            query += ` AND salary <= $${values.length}`;
        }

        if (
            minSalary !== undefined &&
            minSalary !== "" &&
            maxSalary !== undefined &&
            maxSalary !== "" &&
            Number(minSalary) > Number(maxSalary)
        ) {
            return res.status(400).json({
                success: false,
                message: "Minimum salary cannot exceed maximum salary"
            });
        }

        // Sorting
        const allowedFields = ["salary", "post_date"];

        if (sortBy && !allowedFields.includes(sortBy)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sorting field"
            });
        }

        if (!["asc", "desc"].includes(order)) {
            return res.status(400).json({
                success: false,
                message: "Order must be asc or desc"
            });
        }

        const result = await pool.query(query, values);

        const jobs = mergeSort(
            result.rows,
            sortBy || "post_date",
            order
        );

        return res.status(200).json({
            success: true,
            count: jobs.length,
            jobs
        });

    } catch (error) {
        console.error("Error fetching jobs:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Server error"
        });
    }
};

// =====================================================
// CREATE JOB
// =====================================================

export const createjob = async (req, res) => {
    try {
        const {
            roleName,
            techStack,
            location,
            experience,
            salary,
            salaryType,
            jobType,
            postDate,
            category,
            openings,
            overview,
            responsibilities,
            jobCriteria,
            education,
            status,
            deadline
        } = req.body;

        if (!roleName || !roleName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Job role is required"
            });
        }

        const parsedTechStack = parseArray(techStack, "techStack");
        const parsedResponsibilities = parseArray(responsibilities, "responsibilities");
        const parsedJobCriteria = parseArray(jobCriteria, "jobCriteria");
        const parsedEducation = parseArray(education, "education");

        const company = await getCompany(req.user.id);

        if (!company) {
            return res.status(404).json({
                success: false,
                message: "Company profile not found"
            });
        }

        // Daily posting limit: 3 jobs
        const limitResult = await pool.query(
            `SELECT COUNT(*)::int AS total
             FROM jobs
             WHERE company_id = $1
               AND (created_at AT TIME ZONE 'Asia/Kathmandu')::date =
                   (NOW() AT TIME ZONE 'Asia/Kathmandu')::date`,
            [company.company_id]
        );

        if (limitResult.rows[0].total >= 3) {
            return res.status(429).json({
                success: false,
                message: "Daily job posting limit reached. You can post only 3 jobs per day."
            });
        }

        // Nepal date
        const todayResult = await pool.query(
            `SELECT TO_CHAR(
                (NOW() AT TIME ZONE 'Asia/Kathmandu')::date,
                'YYYY-MM-DD'
            ) AS today`
        );

        const today = todayResult.rows[0].today;
        const postDateValue = postDate || today;

        if (postDateValue < today) {
            return res.status(400).json({
                success: false,
                message: "Post date cannot be earlier than today."
            });
        }

        if (!deadline || deadline <= postDateValue) {
            return res.status(400).json({
                success: false,
                message: "Deadline must be at least one day after the post date."
            });
        }

        const salaryValue =
            salary != null && salary !== ""
                ? Number(salary)
                : null;

        const openingsValue =
            openings != null && openings !== ""
                ? Number(openings)
                : 1;

        const categoryValue =
            category != null && category !== ""
                ? Number(category)
                : null;

        if (
            salaryValue !== null &&
            (!Number.isFinite(salaryValue) || salaryValue < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid salary"
            });
        }

        if (!Number.isInteger(openingsValue) || openingsValue <= 0) {
            return res.status(400).json({
                success: false,
                message: "Openings must be a positive integer"
            });
        }

        if (
            categoryValue !== null &&
            (!Number.isInteger(categoryValue) || categoryValue <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID"
            });
        }

        if (status && !["active", "closed"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job status"
            });
        }

        const companyLogo = req.file
            ? req.file.filename
            : company.logo;

        const result = await pool.query(
            `INSERT INTO jobs (
                company_id,
                role_name,
                company_name,
                tech_stack,
                location,
                experience,
                salary,
                salary_type,
                job_type,
                post_date,
                category_id,
                openings,
                overview,
                responsibilities,
                job_criteria,
                education,
                status,
                company_logo,
                deadline
            )
            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8, $9, $10,
                $11, $12, $13, $14, $15,
                $16, $17, $18, $19
            )
            RETURNING *`,
            [
                company.company_id,
                roleName.trim(),
                company.name,
                parsedTechStack,
                location || null,
                experience || null,
                salaryValue,
                salaryType || "/month",
                jobType || null,
                postDateValue,
                categoryValue,
                openingsValue,
                overview || null,
                parsedResponsibilities,
                parsedJobCriteria,
                parsedEducation,
                status || "active",
                companyLogo || null,
                deadline
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Job posted successfully",
            job: result.rows[0]
        });

    } catch (error) {
        console.error("Error creating job:", error);

        const invalid = error.message?.startsWith("Invalid ") || ["23503", "22007", "22P02"].includes(error.code);
        return res.status(invalid ? 400 : 500).json({
            success: false,
            message: invalid ? "Check the job details and selected category." : "Could not post job."
        });
    }
};

// =====================================================
// GET ALL JOBS FOR ADMIN
// =====================================================

export const getAllJobsForAdmin = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT job_id, company_id, role_name, company_name,
                    location, post_date, status, company_logo
             FROM jobs
             ORDER BY post_date DESC NULLS LAST, job_id DESC`
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            jobs: result.rows
        });

    } catch (error) {
        console.error("Get all admin jobs error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not load posted jobs"
        });
    }
};

// =====================================================
// ADMIN DELETE JOB
// =====================================================

export const adminDeleteJob = async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM jobs
             WHERE job_id = $1
             RETURNING job_id`,
            [req.params.id]
        );

        if (!result.rowCount) {
            return res.status(404).json({
                success: false,
                message: "Job post not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job post removed"
        });

    } catch (error) {
        console.error("Admin delete job error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not remove job post"
        });
    }
};

// =====================================================
// DASHBOARD STATISTICS
// =====================================================

export const getDashboardStats = async (req, res) => {
    try {
        const totalJobs = await pool.query(
            "SELECT COUNT(*) FROM jobs"
        );

        const closedJobs = await pool.query(
            "SELECT COUNT(*) FROM jobs WHERE status = 'closed'"
        );

        const activeJobs = await pool.query(
            "SELECT COUNT(*) FROM jobs WHERE status = 'active'"
        );

        const totalApplications = await pool.query(
            "SELECT COUNT(*) FROM applications"
        );

        const companies = await pool.query(
            `SELECT COUNT(DISTINCT company_name)
             FROM jobs
             WHERE status = 'active'`
        );

        return res.status(200).json({
            success: true,
            stats: {
                totalJobs: Number(totalJobs.rows[0].count),
                closedJobs: Number(closedJobs.rows[0].count),
                activeJobs: Number(activeJobs.rows[0].count),
                totalApplications: Number(totalApplications.rows[0].count),
                totalCompanies: Number(companies.rows[0].count)
            }
        });

    } catch (error) {
        console.error("Error fetching dashboard stats:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Server error"
        });
    }
};

// =====================================================
// GET JOBS POSTED BY COMPANIES (ADMIN)
// =====================================================

export const getJobsByAdmin = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                j.*,
                c.email AS company_email,
                (
                    SELECT COUNT(*)::int
                    FROM applications a
                    WHERE a.job_id = j.job_id
                ) AS applicant_count
             FROM jobs j
             LEFT JOIN companies c
                ON j.company_id = c.company_id
             ORDER BY j.created_at DESC`
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            jobs: result.rows
        });

    } catch (error) {
        console.error("Error fetching jobs by admin:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};


// =====================================================
// LEGACY REVIEW ENDPOINT
// No approval workflow is configured in this database.
// =====================================================

export const reviewJob = async (req, res) => {
    return res.status(400).json({
        success: false,
        message: "Job approval is not configured. Jobs use active or closed status."
    });
};

// =====================================================
// GET JOB BY ID
// =====================================================

export const getJobById = async (req, res) => {
    try {
        await closeExpiredJobs();

        const { id } = req.params;

        const result = await pool.query(
            `SELECT *
             FROM jobs
             WHERE job_id = $1`,
            [id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            job: result.rows[0]
        });

    } catch (error) {
        console.error("Error fetching job:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// =====================================================
// UPDATE COMPANY JOB
// =====================================================

export const updateJob = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            roleName,
            techStack,
            location,
            experience,
            salary,
            salaryType,
            jobType,
            category,
            openings,
            overview,
            responsibilities,
            jobCriteria,
            education
        } = req.body;
        const { status, deadline } = req.body;
        if (typeof roleName !== 'string' || !roleName.trim()) {
            return res.status(400).json({ success: false, message: "Job role is required." });
        }
        if (status !== undefined && !["active", "closed"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid job status." });
        }
        if (deadline !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
            return res.status(400).json({ success: false, message: "Enter a valid deadline." });
        }

        const parsedTechStack = parseArray(techStack, "techStack");
        const parsedResponsibilities = parseArray(responsibilities, "responsibilities");
        const parsedJobCriteria = parseArray(jobCriteria, "jobCriteria");
        const parsedEducation = parseArray(education, "education");

        const company = await getCompany(req.user.id);

        if (!company) {
            return res.status(404).json({
                success: false,
                message: "Company not found"
            });
        }

        if (
            salary !== undefined &&
            salary !== "" &&
            (!Number.isFinite(Number(salary)) || Number(salary) < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid salary"
            });
        }

        if (
            openings !== undefined &&
            openings !== "" &&
            (!Number.isInteger(Number(openings)) || Number(openings) <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid openings"
            });
        }

        if (
            category != null &&
            category !== "" &&
            (!Number.isInteger(Number(category)) || Number(category) <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID"
            });
        }

        const result = await pool.query(
            `UPDATE jobs
             SET role_name = $1,
                 tech_stack = $2,
                 location = $3,
                 experience = $4,
                 salary = $5,
                 salary_type = $6,
                 job_type = $7,
                 category_id = $8,
                 openings = $9,
                 overview = $10,
                 responsibilities = $11,
                 job_criteria = $12,
                 education = $13,
                 company_logo = COALESCE($14, company_logo),
                 status = COALESCE($17, status),
                 deadline = COALESCE($18::date, deadline)
             WHERE job_id = $15
               AND company_id = $16
             RETURNING *`,
            [
                roleName,
                parsedTechStack,
                location,
                experience,
                salary === "" || salary == null ? null : Number(salary),
                salaryType,
                jobType,
                category ? Number(category) : null,
                openings ? Number(openings) : 1,
                overview,
                parsedResponsibilities,
                parsedJobCriteria,
                parsedEducation,
                req.file ? req.file.filename : null,
                id,
                company.company_id,
                status || null,
                deadline || null
            ]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job updated successfully",
            job: result.rows[0]
        });

    } catch (error) {
        console.error("Update job error:", error);

        return res.status(400).json({
            success: false,
            message: error.message || "Could not update job"
        });
    }
};

// =====================================================
// DELETE COMPANY JOB
// =====================================================

export const deleteJob = async (req, res) => {
    try {
        const { id } = req.params;

        const company = await getCompany(req.user.id);

        if (!company) {
            return res.status(404).json({
                success: false,
                message: "Company not found"
            });
        }

        const hasApplications = await pool.query(
            `SELECT 1 FROM applications a JOIN jobs j ON j.job_id = a.job_id
             WHERE j.job_id = $1 AND j.company_id = $2 LIMIT 1`,
            [id, company.company_id]
        );
        if (hasApplications.rows.length) {
            return res.status(409).json({ success: false, message: "This job has applications. Close it to preserve application records." });
        }
        const result = await pool.query(
            `DELETE FROM jobs
             WHERE job_id = $1
               AND company_id = $2
             RETURNING job_id`,
            [id, company.company_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job deleted successfully"
        });

    } catch (error) {
        console.error("Delete job error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// =====================================================
// CLOSE COMPANY JOB
// =====================================================

export const closeJob = async (req, res) => {
    try {
        const { id } = req.params;

        const company = await getCompany(req.user.id);

        if (!company) {
            return res.status(404).json({
                success: false,
                message: "Company not found"
            });
        }

        const result = await pool.query(
            `UPDATE jobs
             SET status = 'closed'
             WHERE job_id = $1
               AND company_id = $2
             RETURNING *`,
            [id, company.company_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job opening closed successfully",
            job: result.rows[0]
        });

    } catch (error) {
        console.error("Close job error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// =====================================================
// ADMIN UPDATE JOB
// =====================================================

export const adminUpdateJob = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            roleName,
            techStack,
            location,
            experience,
            salary,
            salaryType,
            jobType,
            category,
            openings,
            overview,
            responsibilities,
            jobCriteria,
            education,
            status
        } = req.body;

        if (
            status !== undefined &&
            !["active", "closed"].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Status must be active or closed"
            });
        }

        if (
            salary !== undefined &&
            salary !== "" &&
            (!Number.isFinite(Number(salary)) || Number(salary) < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid salary"
            });
        }

        if (
            openings !== undefined &&
            openings !== "" &&
            (!Number.isInteger(Number(openings)) || Number(openings) <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid openings"
            });
        }

        if (
            category !== undefined &&
            category !== "" &&
            (!Number.isInteger(Number(category)) || Number(category) <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID"
            });
        }

        const fields = [];
        const values = [];

        const addField = (column, value) => {
            if (value === undefined) return;

            values.push(value);
            fields.push(`${column} = $${values.length}`);
        };

        addField("role_name", roleName);

        addField(
            "tech_stack",
            techStack === undefined
                ? undefined
                : parseArray(techStack, "techStack")
        );

        addField("location", location);
        addField("experience", experience);

        addField(
            "salary",
            salary === undefined
                ? undefined
                : salary === ""
                    ? null
                    : Number(salary)
        );

        addField("salary_type", salaryType);
        addField("job_type", jobType);

        addField(
            "category_id",
            category === undefined
                ? undefined
                : category === ""
                    ? null
                    : Number(category)
        );

        addField(
            "openings",
            openings === undefined
                ? undefined
                : openings === ""
                    ? null
                    : Number(openings)
        );

        addField("overview", overview);

        addField(
            "responsibilities",
            responsibilities === undefined
                ? undefined
                : parseArray(responsibilities, "responsibilities")
        );

        addField(
            "job_criteria",
            jobCriteria === undefined
                ? undefined
                : parseArray(jobCriteria, "jobCriteria")
        );

        addField(
            "education",
            education === undefined
                ? undefined
                : parseArray(education, "education")
        );

        addField("status", status);

        if (req.file) {
            addField("company_logo", req.file.filename);
        }

        if (!fields.length) {
            return res.status(400).json({
                success: false,
                message: "No changes provided"
            });
        }

        values.push(id);

        const result = await pool.query(
            `UPDATE jobs
             SET ${fields.join(", ")}
             WHERE job_id = $${values.length}
             RETURNING *`,
            values
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Job post not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job post updated successfully",
            job: result.rows[0]
        });

    } catch (error) {
        console.error("Admin update job error:", error);

        return res.status(400).json({
            success: false,
            message: error.message || "Could not update job post"
        });
    }
};

// =====================================================
// GET COMPANY JOBS WITH APPLICANT COUNTS
// =====================================================

export const getCompanyJobsForApplications = async (req, res) => {
    try {
        await closeExpiredJobs();

        const company = await getCompany(req.user.id);

        if (!company) {
            return res.status(404).json({
                success: false,
                message: "Company profile not found"
            });
        }

        const result = await pool.query(
            `SELECT
                j.job_id,
                j.role_name,
                j.company_name,
                j.company_logo,
                j.location,
                j.job_type,
                j.experience,
                j.salary,
                j.salary_type,
                j.post_date,
                j.deadline,
                j.status,
                COUNT(a.application_id)::int AS applicant_count
             FROM jobs j
             LEFT JOIN applications a
                ON a.job_id = j.job_id
             WHERE j.company_id = $1
             GROUP BY j.job_id
             ORDER BY j.created_at DESC`,
            [company.company_id]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            jobs: result.rows
        });

    } catch (error) {
        console.error("Get company jobs for applications error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not load company jobs"
        });
    }
};
