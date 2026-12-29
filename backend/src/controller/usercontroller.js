
import pool from "../db/db.js";
import path from "path";
import fs from "fs/promises";
import bcrypt from "bcrypt";
import { normalizeSkills } from "../utils/jobseekerValidation.js";

// List registered users for the admin page.
export const getAdminUsers = async (req, res) => {
    try {
        const search = String(req.query.search || "").trim();
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
        const offset = (page - 1) * limit;
        const result = await pool.query(
            `SELECT id, username, email, role, phone, resume
             FROM users
             WHERE role = 'user'
               AND ($1 = '' OR username ILIKE '%' || $1 || '%' OR email ILIKE '%' || $1 || '%')
             ORDER BY id DESC
             LIMIT $2 OFFSET $3`,
            [search, limit, offset]
        );
        const count = await pool.query(
            `SELECT COUNT(*)::int AS total FROM users
             WHERE role = 'user'
               AND ($1 = '' OR username ILIKE '%' || $1 || '%' OR email ILIKE '%' || $1 || '%')`,
            [search]
        );
        const total = count.rows[0].total;
        return res.json({
            success: true,
            users: result.rows.map(user => ({ ...user, is_active: true })),
            total,
            totalPages: Math.max(1, Math.ceil(total / limit))
        });
    } catch (err) {
        console.error("Get admin users error:", err);
        return res.status(500).json({ success: false, message: "Could not load registered users" });
    }
};

export const getAdminUserStats = async (req, res) => {
    try {
        const result = await pool.query("SELECT COUNT(*)::int AS total_users FROM users WHERE role = 'user'");
        return res.json({ success: true, stats: result.rows[0] });
    } catch (err) {
        console.error("Get admin user stats error:", err);
        return res.status(500).json({ success: false, message: "Could not load user count" });
    }
};

export const updateUserStatus = async (req, res) => {
    try {
        const isActive = req.body?.isActive;
        if (typeof isActive !== "boolean") {
            return res.status(400).json({ success: false, message: "isActive must be true or false" });
        }
        const result = await pool.query(
            "UPDATE users SET is_active = $1 WHERE id = $2 RETURNING id, is_active",
            [isActive, req.params.id]
        );
        if (!result.rows.length) return res.status(404).json({ success: false, message: "User not found" });
        return res.json({ success: true, user: result.rows[0] });
    } catch (err) {
        console.error("Update user status error:", err);
        if (err.code === "42703") {
            return res.status(400).json({ success: false, message: "User status is not supported by the current database schema" });
        }
        return res.status(500).json({ success: false, message: "Could not update user status" });
    }
};

// Get user profile
export const getProfile = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, username, email, role, phone, resume, date_of_birth,
                    gender, address, education, skills, experience,
                    preferred_job_type, preferred_category_id
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Get profile error:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// Update user profile
export const updateProfile = async (req, res) => {
    let uploadedFile = req.file?.path;
    const removeUploadedFile = async () => {
        if (!uploadedFile) return;
        try {
            await fs.unlink(uploadedFile);
        } catch (error) {
            if (error.code !== "ENOENT") throw error;
        }
        uploadedFile = null;
    };
    try {
        const {
            username,
            email,
            phone,
            date_of_birth,
            gender,
            address,
            education,
            skills,
            experience,
            preferred_job_type,
            preferred_category_id
        } = req.body;
        const updateData = {};

        const fieldErrors = {};
        const has = key => Object.prototype.hasOwnProperty.call(req.body, key);

        if (has("username")) {
            const value = String(username || "").trim();
            if (value.length < 2 || value.length > 50) fieldErrors.username = "Name must be 2-50 characters.";
            else updateData.username = value;
        }
        if (has("email")) {
            const value = String(email || "").trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) || value.length > 100) {
                fieldErrors.email = "Enter a valid email address.";
            } else updateData.email = value;
        }
        if (has("phone")) {
            const value = String(phone || "").trim();
            if (!/^(98|97)\d{8}$/.test(value)) fieldErrors.phone = "Enter a valid 10-digit Nepal mobile number.";
            else updateData.phone = value;
        }
        if (has("date_of_birth")) {
            const value = String(date_of_birth || "");
            const parsed = new Date(`${value}T00:00:00Z`);
            if (!/^\d{4}-\d{2}-\d{2}$/.test(value)
                || Number.isNaN(parsed.getTime())
                || parsed.toISOString().slice(0, 10) !== value
                || value > new Date().toISOString().slice(0, 10)) {
                fieldErrors.date_of_birth = "Enter a valid date of birth that is not in the future.";
            } else updateData.date_of_birth = value;
        }
        if (has("gender")) {
            const value = String(gender || "");
            if (!["Male", "Female", "Other", "Prefer not to say"].includes(value)) {
                fieldErrors.gender = "Choose a valid gender option.";
            } else updateData.gender = value;
        }
        if (has("address")) {
            const value = String(address || "").trim();
            if (value.length < 3 || value.length > 500) fieldErrors.address = "Address must be 3-500 characters.";
            else updateData.address = value;
        }
        if (has("education")) {
            const value = String(education || "").trim();
            if (value.length < 2 || value.length > 500) fieldErrors.education = "Education must be 2–500 characters.";
            else updateData.education = value;
        }
        if (has("skills")) {
            const value = normalizeSkills(skills);
            if (value.some(skill => skill.length > 60)) fieldErrors.skills = "Each skill must be 60 characters or fewer.";
            else updateData.skills = value;
        }
        if (has("experience")) {
            const value = String(experience || "").trim();
            if (value.length === 0 || value.length > 100) fieldErrors.experience = "Enter experience (up to 100 characters).";
            else updateData.experience = value;
        }

        const preferenceTypeProvided = has("preferred_job_type");
        const preferenceCategoryProvided = has("preferred_category_id");
        if (preferenceTypeProvided) {
            const type = String(preferred_job_type || "").trim();
            if (type.length > 100) {
                fieldErrors.preferred_job_type = "Choose a job type.";
            } else {
                updateData.preferred_job_type = type || null;
            }
        }
        if (preferenceCategoryProvided) {
            const categoryId = Number(preferred_category_id);
            if (preferred_category_id && (!Number.isInteger(categoryId) || categoryId <= 0)) {
                fieldErrors.preferred_category_id = "Choose a job field.";
            } else {
                updateData.preferred_category_id = preferred_category_id ? categoryId : null;
            }
        }

        if (Object.keys(fieldErrors).length > 0) {
            await removeUploadedFile();
            return res.status(400).json({
                success: false,
                message: "Please correct the highlighted fields.",
                fieldErrors
            });
        }

        if (req.file && req.user.role === "user") {
            const extension = path.extname(req.file.originalname)
                .toLowerCase();
            const signature = await fs.readFile(req.file.path);
            if (extension !== ".pdf" || signature.subarray(0, 5).toString() !== "%PDF-") {
                await fs.unlink(req.file.path);
                uploadedFile = null;
                return res.status(400).json({
                    success: false,
                    message: "Upload a valid PDF resume."
                });
            }
            updateData.resume = req.file.filename;
        } else if (req.file) {
            await fs.unlink(req.file.path);
            uploadedFile = null;
            return res.status(403).json({
                success: false,
                message: "Only job seekers can upload resumes"
            });
        }

        const columnMap = {
            username: "username",
            email: "email",
            phone: "phone",
            resume: "resume",
            date_of_birth: "date_of_birth",
            gender: "gender",
            address: "address",
            education: "education",
            skills: "skills",
            experience: "experience",
            preferred_job_type: "preferred_job_type",
            preferred_category_id: "preferred_category_id"
        };

        const fields = Object.keys(updateData);

        if (fields.length === 0) {
            await removeUploadedFile();
            return res.status(400).json({
                success: false,
                message: "No fields provided to update"
            });
        }

        const values = fields.map(field => updateData[field]);

        const setQuery = fields
            .map((field, index) =>
                `${columnMap[field]} = $${index + 1}`
            )
            .join(", ");

        values.push(req.user.id);

        const result = await pool.query(
            `UPDATE users
             SET ${setQuery}, updated_at = CURRENT_TIMESTAMP
             WHERE id = $${values.length}
             RETURNING id, username, email, role, phone, resume, date_of_birth,
                       gender, address, education, skills, experience,
                       preferred_job_type, preferred_category_id`,
            values
        );

        if (result.rows.length === 0) {
            await removeUploadedFile();
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Update profile error:", err);
        try {
            await removeUploadedFile();
        } catch (cleanupError) {
            console.error("Could not remove rejected resume upload:", cleanupError);
        }

        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Username or email already exists",
                fieldErrors: err.constraint === "users_email_key"
                    ? { email: "An account with this email already exists." }
                    : { username: "This name is already in use." }
            });
        }
        if (err.code === "23503") {
            return res.status(400).json({
                success: false,
                message: "Choose an existing job field.",
                fieldErrors: { preferred_category_id: "Choose an existing job field." }
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== "string" || typeof newPassword !== "string"
        || newPassword.length < 8 || !/[^A-Za-z0-9\s]/.test(newPassword)
        || Buffer.byteLength(newPassword, "utf8") > 72) {
        return res.status(400).json({ success: false, message: "Enter your current password and a new password with at least 8 characters, one special character, and at most 72 bytes." });
    }
    try {
        const result = await pool.query("SELECT password FROM users WHERE id = $1", [req.user.id]);
        if (!result.rows.length || !(await bcrypt.compare(currentPassword, result.rows[0].password))) {
            return res.status(400).json({ success: false, message: "Current password is incorrect." });
        }
        const hash = await bcrypt.hash(newPassword, 10);
        await pool.query("UPDATE users SET password = $1 WHERE id = $2", [hash, req.user.id]);
        return res.json({ success: true, message: "Password changed successfully." });
    } catch (error) {
        console.error("Change password error:", error);
        return res.status(500).json({ success: false, message: "Could not change password." });
    }
};


export const getResumes = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT u.resume
             FROM users u
             WHERE u.id = $1
               AND (
                 $2 = 'admin'
                 OR ($2 = 'user' AND u.id = $3)
                 OR ($2 = 'company' AND EXISTS (
                   SELECT 1
                   FROM applications a
                   JOIN jobs j ON j.job_id = a.job_id
                   JOIN companies c ON c.company_id = j.company_id
                   WHERE a.user_id = u.id AND c.user_id = $3
                 ))
               )`,
            [req.params.id, req.user.role, req.user.id]
        );

        if (result.rows.length === 0 || !result.rows[0].resume) {
            return res.status(404).json({
                success: false,
                message: "Resume not found"
            });
        }

     
        const filename = path.basename(result.rows[0].resume);

        const filePath = path.resolve(
            process.cwd(),
            "uploads",
            "resumes",
            filename
        );

        return res.download(filePath, filename, (err) => {
            if (err && !res.headersSent) {
                console.error("Resume download error:", err);

                return res.status(404).json({
                    success: false,
                    message: "Resume file not found on the server"
                });
            }
        });

    } catch (err) {
        console.error("Get resume error:", err);

        return res.status(500).json({
            success: false,
            message: "Could not access resume"
        });
    }
};

export const getUserDashboard = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                COUNT(*)::int AS total_applied,
                COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
                COUNT(*) FILTER (WHERE status = 'shortlisted')::int AS shortlisted,
                COUNT(*) FILTER (WHERE status IN ('selected', 'accepted'))::int AS selected,
                COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected
             FROM applications
             WHERE user_id = $1`,
            [req.user.id]
        );
        return res.json({ success: true, stats: result.rows[0] });
    } catch (error) {
        console.error("Get jobseeker dashboard error:", error);
        return res.status(500).json({ success: false, message: "Could not load your dashboard." });
    }
};
// Permanently delete a registered user
export const deleteAdminUser = async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM users
             WHERE id = $1 AND role = 'user'
             RETURNING id, username`,
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.json({
            success: true,
            message: "User deleted successfully",
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Delete user error:", err);

        return res.status(500).json({
            success: false,
            message: "Could not delete user. They may have related records."
        });
    }
};
