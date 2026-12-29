import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../db/db.js";
import { normalizeSkills, validateJobseekerRegistration } from "../utils/jobseekerValidation.js";
// REGISTER
export const register = async (req, res) => {
    try {
        const {
            username,
            email,
            password,
            role,
            companyName,
            phone,
            address,
            website,
            description,
            dateOfBirth,
            gender,
            education,
            skills,
            experience
        } = req.body;
        const allowedRoles = ["user", "company"];
        const userRole = role || "user";

        if (!allowedRoles.includes(userRole)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role. Use user or company."
            });
        }

        if (userRole === "user") {
            const fieldErrors = validateJobseekerRegistration(req.body);
            if (Object.keys(fieldErrors).length > 0) {
                return res.status(400).json({
                    success: false,
                    message: "Please correct the highlighted fields.",
                    fieldErrors
                });
            }
        } else {
            if (!username || !email || !password) {
                return res.status(400).json({
                    success: false,
                    message: "Name, email, and password are required."
                });
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim())) {
                return res.status(400).json({ success: false, message: "Enter a valid email address." });
            }

            if (String(password).length < 8) {
                return res.status(400).json({
                    success: false,
                    message: "Password must be at least 8 characters."
                });
            }
        }

        const userExists = await pool.query(
            `SELECT id, email FROM users
             WHERE lower(email) = lower($1) OR username = $2`,
            [String(email).trim(), String(username).trim()]
        );

        if (userExists.rows.length > 0) {
            const duplicateEmail = userExists.rows.some(
                existing => existing.email.toLowerCase() === String(email).trim().toLowerCase()
            );
            return res.status(409).json({
                success: false,
                message: "Email or username already exists.",
                ...(userRole === "user" ? {
                    fieldErrors: duplicateEmail
                        ? { email: "An account with this email already exists." }
                        : { username: "This name is already in use." }
                } : {})
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const client = await pool.connect();
        let result;
        try {
            await client.query("BEGIN");
            result = await client.query(
                `INSERT INTO users (
                    username, email, password, role, phone, date_of_birth,
                    gender, address, education, skills, experience
                 )
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                 RETURNING id, username, email, role`,
                [
                    String(username).trim(),
                    String(email).trim().toLowerCase(),
                    hashedPassword,
                    userRole,
                    phone || null,
                    userRole === "user" ? dateOfBirth : null,
                    userRole === "user" ? gender : null,
                    userRole === "user" ? String(address).trim() : address || null,
                    userRole === "user" ? String(education).trim() : null,
                    userRole === "user" ? normalizeSkills(skills) : [],
                    userRole === "user" ? String(experience).trim() : null
                ]
            );
            if (userRole === "company") {
                if (!companyName) {
                    await client.query("ROLLBACK");
                    return res.status(400).json({ success: false, message: "Company name is required." });
                }
                await client.query(
                    `INSERT INTO companies (name, email, phone, address, website, description, user_id)
                     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [companyName, email, phone || null, address || null, website || null, description || null, result.rows[0].id]
                );
            }
            await client.query("COMMIT");
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }

        return res.status(201).json({
            success: true,
            message: "Registration successful.",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Register error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Email or username already exists.",
                ...(req.body?.role === "user" ? {
                    fieldErrors: error.constraint === "users_email_key"
                        ? { email: "An account with this email already exists." }
                        : { username: "This name is already in use." }
                } : {})
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// LOGIN
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim())) {
            return res.status(400).json({ success: false, message: "Enter a valid email address." });
        }

        const result = await pool.query(
            `SELECT id, username, email, password, role,
                    preferred_job_type, preferred_category_id
             FROM users
             WHERE lower(email) = lower($1)`,
            [String(email).trim()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                preferredJobType: user.preferred_job_type,
                preferredCategoryId: user.preferred_category_id,
                needsPreferences: user.role === "user"
                    && (!user.preferred_job_type || !user.preferred_category_id)
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


