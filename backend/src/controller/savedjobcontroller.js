
import pool from "../db/db.js";

// Explicit save and remove operations are idempotent and scoped to the token owner.
export const saveJob = async (req, res) => {
    try {
        const result = await pool.query(
            `INSERT INTO saved_jobs (user_id, job_id)
             SELECT $1, job_id FROM jobs WHERE job_id = $2
             ON CONFLICT (user_id, job_id) DO NOTHING RETURNING job_id`,
            [req.user.id, req.params.jobId]
        );
        if (!result.rows.length) {
            const exists = await pool.query("SELECT 1 FROM jobs WHERE job_id = $1", [req.params.jobId]);
            if (!exists.rows.length) return res.status(404).json({ success: false, message: "Job not found." });
        }
        return res.json({ success: true, saved: true, message: "Job saved." });
    } catch (error) {
        console.error("Save job error:", error);
        return res.status(500).json({ success: false, message: "Could not save job." });
    }
};

export const removeSavedJob = async (req, res) => {
    try {
        await pool.query("DELETE FROM saved_jobs WHERE user_id = $1 AND job_id = $2", [req.user.id, req.params.jobId]);
        return res.json({ success: true, saved: false, message: "Job removed from saved jobs." });
    } catch (error) {
        console.error("Remove saved job error:", error);
        return res.status(500).json({ success: false, message: "Could not remove saved job." });
    }
};

// Toggle saved job
export const toggleSaveJob = async (req, res) => {
    try {
        const userId = req.user.id;
        const { jobId } = req.params;

        const job = await pool.query(`SELECT job_id FROM jobs WHERE job_id = $1`, [jobId]);

        if (job.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }

        const existing = await pool.query(`SELECT saved_id FROM saved_jobs WHERE user_id = $1 AND job_id = $2`, [userId, jobId]);

        if (existing.rows.length > 0) {
            await pool.query(`DELETE FROM saved_jobs WHERE user_id = $1 AND job_id = $2`, [userId, jobId]);

            return res.status(200).json({ success: true, message: "Job removed from saved jobs", saved: false });
        }

        await pool.query(`INSERT INTO saved_jobs (user_id, job_id) VALUES ($1, $2)`, [userId, jobId]);

        return res.status(201).json({ success: true, message: "Job saved successfully", saved: true });

    } catch (error) {
        console.error("Toggle save job error:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

// Get all saved jobs by user
export const getSavedJobs = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(`SELECT s.saved_id, s.saved_at, j.* FROM saved_jobs s JOIN jobs j ON s.job_id = j.job_id WHERE s.user_id = $1 ORDER BY s.saved_at DESC`, [userId]);

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            savedJobs: result.rows
        });

    } catch (error) {
        console.error("Get saved jobs error:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};
