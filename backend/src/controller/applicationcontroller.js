import pool from "../db/db.js";
import path from "path";
import { closeExpiredJobs } from "../utils/jobDeadline.js";
import { rankApplicant } from "../utils/applicantRanking.js";
import { mergeSort } from "../utils/mergesort.js";
export const getAllApplicantsForAdmin = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.application_id, a.job_id, u.id AS user_id, a.status, a.applied_at, a.match_score,
              u.username, u.email,
              j.role_name, j.company_name
       FROM users u
       LEFT JOIN applications a ON a.user_id = u.id
       LEFT JOIN jobs j ON j.job_id = a.job_id
       WHERE u.role = 'user'
       ORDER BY a.applied_at DESC NULLS LAST, u.id DESC, a.application_id DESC`
    );
    return res.json({ success: true, count: result.rows.length, applicants: result.rows });
  } catch (error) {
    console.error("Get all admin applicants error:", error);
    return res.status(500).json({ success: false, message: "Could not load applicants" });
  }
};
// User applies for a job
export const applyJob = async (req, res) => {
  try {
    await closeExpiredJobs();
    const jobId = req.params.id;
    const userId = req.user.id;
    // Check job ID
    if (!jobId) {
      return res.status(400).json({
        success: false,
        message: "Job ID is required",
      });
    }
    // Check whether job exists
    const job = await pool.query(
      `SELECT job_id, tech_stack, experience, education
       FROM jobs
       WHERE job_id = $1
         AND status = 'active'
         AND (deadline IS NULL OR deadline >= CURRENT_DATE)`,
      [jobId],
    );

    if (job.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Job not found or unavailable",
      });
    }
    // Check whether user profile is completed
    const userProfile = await pool.query(
      `SELECT username, email, resume, skills, experience, education FROM users WHERE id = $1`,
      [userId],
    );

    if (userProfile.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }
    const profile = userProfile.rows[0];
    const resumeExtension = profile.resume
      ? path.extname(String(profile.resume).split("?")[0]).toLowerCase()
      : "";
    if (resumeExtension !== ".pdf") {
      return res.status(400).json({
        success: false,
        message: "Upload a valid PDF resume before applying.",
        resumeRequired: true,
      });
    }

    // Check whether user has already applied
    const existingApplication = await pool.query(
      `SELECT * FROM applications WHERE job_id = $1 AND user_id = $2`,
      [jobId, userId],
    );
    if (existingApplication.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job",
      });
    }

    // Insert new application
    const ranking = rankApplicant(profile, job.rows[0]);
    const newApplication = await pool.query(
      `INSERT INTO applications (job_id, user_id, status, match_score, match_components, scored_at)
       VALUES ($1, $2, 'pending', $3, $4, NOW()) RETURNING *`,
      [jobId, userId, ranking.match_score, JSON.stringify(ranking.match_components)],
    );
    return res.status(201).json({
      success: true,
      message: "Job application submitted successfully",
      application: newApplication.rows[0],
    });
  } catch (error) {
    console.error("Apply job error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Get all applicants for a job (Admin)
export const getApplicantsByAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    // Check whether the job exists
    const job = await pool.query(
      `SELECT job_id, role_name, company_name
       FROM jobs
       WHERE job_id = $1`,
      [id]
    );

    if (job.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Job not found"
      });
    }

    // Get complete applicant information
    const applicants = await pool.query(
      `SELECT
          a.application_id,
          a.job_id,
          a.user_id,
          a.status,
          a.applied_at,
          a.match_score,
          a.match_components,

          u.username,
          u.email,
          u.phone,
          u.address,
          u.education,
          u.experience,
          u.skills,
          u.resume

       FROM applications a
       JOIN users u ON a.user_id = u.id

       WHERE a.job_id = $1

       ORDER BY a.applied_at DESC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      jobName: job.rows[0].role_name,
      companyName: job.rows[0].company_name,
      count: applicants.rows.length,
      applicants: applicants.rows
    });

  } catch (error) {
    console.error("Admin fetch applicants error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load applicants"
    });
  }
};


// Get applicants for a company's own job
export const getApplicants = async (req, res) => {
  try {
    const { id } = req.params;

    const company = await pool.query(
      `SELECT company_id FROM companies WHERE user_id = $1`,
      [req.user.id],
    );

    if (company.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Company not found" });
    }

    const job = await pool.query(
      `SELECT job_id, role_name, tech_stack, experience, education FROM jobs WHERE job_id = $1 AND company_id = $2`,
      [id, company.rows[0].company_id],
    );

    if (job.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    const applicants = await pool.query(
      `SELECT a.application_id, a.job_id, a.user_id, a.status, a.applied_at,
              u.username, u.email, u.phone, u.resume, u.address, u.education, u.skills, u.experience
       FROM applications a JOIN users u ON a.user_id = u.id
       WHERE a.job_id = $1 ORDER BY a.applied_at DESC`,
      [id],
    );

    const ranked = mergeSort(applicants.rows.map(applicant => rankApplicant(applicant, job.rows[0])), "match_score", "desc");
    // Refresh the stored score when profile or job requirements have changed.
    if (ranked.length) {
      await pool.query(
        `UPDATE applications a SET match_score = r.score, match_components = r.components, scored_at = NOW()
         FROM jsonb_to_recordset($1::jsonb) AS r(id integer, score integer, components jsonb)
         WHERE a.application_id = r.id AND a.job_id = $2`,
        [JSON.stringify(ranked.map(a => ({ id: a.application_id, score: a.match_score, components: a.match_components }))), id]
      );
    }
    return res
      .status(200)
      .json({
        success: true,
        jobName: job.rows[0].role_name,
        count: applicants.rows.length,
        applicants: ranked,
      });
  } catch (error) {
    console.error("Error fetching applicants:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
// Get all jobs applied by a user

export const getAppliedJobs = async (req, res) => {
    try {
        const userId = req.user.id;

        const applications = await pool.query(
            `SELECT
                a.application_id,
                a.status AS application_status,
                a.applied_at,
                j.job_id,
                j.role_name,
                j.company_name,
                j.company_logo,
                j.location,
                j.salary,
                j.salary_type,
                j.job_type,
                j.experience,
                j.post_date,
                j.deadline
             FROM applications a
             JOIN jobs j ON a.job_id = j.job_id
             WHERE a.user_id = $1
             ORDER BY a.applied_at DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            count: applications.rows.length,
            applications: applications.rows
        });

    } catch (error) {
        console.error("Get applied jobs error:", error);
        return res.status(500).json({
            success: false,
            message: "Could not load your applications"
        });
    }
};

export const updateApplicationStatus = async (req, res) => {
    const { status } = req.body;
    if (!['pending', 'shortlisted', 'selected', 'rejected', 'accepted'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid application status.' });
    }
    try {
        const result = await pool.query(
            `UPDATE applications a SET status = $1
             FROM jobs j JOIN companies c ON c.company_id = j.company_id
             WHERE a.application_id = $2 AND a.job_id = j.job_id AND c.user_id = $3
             RETURNING a.application_id, a.status`,
            [status, req.params.id, req.user.id]
        );
        if (!result.rows.length) return res.status(404).json({ success: false, message: 'Application not found.' });
        return res.json({ success: true, application: result.rows[0] });
    } catch (error) {
        console.error('Update application status error:', error);
        return res.status(500).json({ success: false, message: 'Could not update application status.' });
    }
};
