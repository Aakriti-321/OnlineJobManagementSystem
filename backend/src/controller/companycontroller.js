
import pool from "../db/db.js";

export const getCompanyDashboard = async (req, res) => {
    try {
        const companyResult = await pool.query(
            `SELECT company_id, name, email, phone, address, website, description, logo
             FROM companies WHERE user_id = $1 LIMIT 1`,
            [req.user.id]
        );
        if (!companyResult.rows.length) {
            return res.status(404).json({ success: false, message: "Company profile not found." });
        }
        const company = companyResult.rows[0];
        const statsResult = await pool.query(
            `SELECT COUNT(DISTINCT j.job_id)::int AS total_jobs,
                    COUNT(DISTINCT j.job_id) FILTER (WHERE j.status = 'active')::int AS active_jobs,
                    COUNT(DISTINCT j.job_id) FILTER (WHERE j.status IS DISTINCT FROM 'active')::int AS inactive_jobs,
                    COUNT(a.application_id)::int AS applicants,
                    COUNT(a.application_id) FILTER (WHERE a.status = 'pending')::int AS pending_applications
             FROM jobs j
             LEFT JOIN applications a ON a.job_id = j.job_id
             WHERE j.company_id = $1`,
            [company.company_id]
        );
        const jobsResult = await pool.query(
            `SELECT j.*,
                    COUNT(a.application_id)::int AS applicant_count
             FROM jobs j
             LEFT JOIN applications a ON a.job_id = j.job_id
             WHERE j.company_id = $1
             GROUP BY j.job_id
             ORDER BY j.post_date DESC NULLS LAST, j.job_id DESC`,
            [company.company_id]
        );
        return res.json({ success: true, company, stats: statsResult.rows[0], jobs: jobsResult.rows });
    } catch (error) {
        console.error("Get company dashboard error:", error);
        return res.status(500).json({ success: false, message: "Could not load the company dashboard." });
    }
};

// Get all companies
export const getCompanies = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT company_id, name, address, website, description, logo, created_at FROM companies ORDER BY created_at DESC NULLS LAST"
        );
        res.status(200).json({
            success: true,
            companies: result.rows
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getCompaniesForAdmin = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT company_id, name, email, address, phone, website, description, logo, user_id, created_at
             FROM companies ORDER BY created_at DESC NULLS LAST, company_id DESC`
        );
        return res.json({ success: true, companies: result.rows });
    } catch (error) {
        console.error("Get admin companies error:", error);
        return res.status(500).json({ success: false, message: "Could not load companies" });
    }
};
// Add a company
export const addCompany = async (req, res) => {
    try {
        const { name, email, website } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                success: false,
                message: "Company name and email are required"
            });
        }

        const logo = req.file ? req.file.filename : null;

        const result = await pool.query(
            `INSERT INTO companies (name, email, logo, website, user_id)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [name, email, logo, website || null, req.user.id]
        );

        res.status(201).json({
            success: true,
            message: "Company added successfully!",
            company: result.rows[0]
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
//delete company
export const deleteCompany = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if company exists
        const company = await pool.query(
            "SELECT * FROM companies WHERE company_id = $1",
            [id]
        );

        if (company.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Company not found"
            });
        }
        await pool.query(
            "DELETE FROM companies WHERE company_id = $1",
            [id]
        );

        return res.status(200).json({
            success: true,
            message: "Company deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const updateCompanyProfile = async (req, res) => {
    let client;
    try {
        const { companyName, email, phone, address, website, description } = req.body;

        if (typeof companyName !== 'string' || !companyName.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a company name and valid email address."
            });
        }

        const newLogo = req.file ? req.file.filename : null;

        client = await pool.connect();
        await client.query("BEGIN");
        const result = await client.query(
            `UPDATE companies
             SET name = $1,
                 email = $2,
                 phone = $3,
                 address = $4,
                 logo = COALESCE($5, logo), website = $7, description = $8
             WHERE user_id = $6
             RETURNING company_id, name, email, phone, address, website, description, logo`,
            [
                companyName.trim(),
                email.trim().toLowerCase(),
                phone || null,
                address || null,
                newLogo,
                req.user.id,
                website || null,
                description || null
            ]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Company profile not found."
            });
        }
        await client.query("UPDATE users SET email = $1, username = $2 WHERE id = $3",
            [email.trim().toLowerCase(), companyName.trim(), req.user.id]);
        await client.query("UPDATE jobs SET company_name = $1, company_logo = COALESCE($2, company_logo) WHERE company_id = $3",
            [companyName.trim(), newLogo, result.rows[0].company_id]);
        await client.query("COMMIT");

        return res.status(200).json({
            success: true,
            message: "Company profile updated successfully.",
            company: result.rows[0],
            companyLogo: result.rows[0].logo
        });

    } catch (error) {
        if (client) await client.query("ROLLBACK").catch(() => {});
        console.error("Update company profile error:", error);

        return res.status(error.code === "23505" ? 409 : 500).json({
            success: false,
            message: error.code === "23505" ? "That name or email is already in use." : "Could not update company profile."
        });
    } finally {
        client?.release();
    }
};

// Admin: Update company details
export const updateCompanyByAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name,
            email,
            phone,
            address,
            website,
            description
        } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                success: false,
                message: "Company name and email are required."
            });
        }

        const newLogo = req.file ? req.file.filename : null;

        const result = await pool.query(
            `UPDATE companies
             SET name = $1,
                 email = $2,
                 phone = $3,
                 address = $4,
                 website = $5,
                 description = $6,
                 logo = COALESCE($7, logo)
             WHERE company_id = $8
             RETURNING *`,
            [
                name.trim(),
                email.trim(),
                phone || null,
                address || null,
                website || null,
                description || null,
                newLogo,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Company not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Company updated successfully!",
            company: result.rows[0]
        });

    } catch (error) {
        console.error("Admin update company error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update company."
        });
    }
};
