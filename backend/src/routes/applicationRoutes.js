import express from "express";
import { applyJob, getApplicants, getApplicantsByAdmin, getAppliedJobs, getAllApplicantsForAdmin, updateApplicationStatus } from "../controller/applicationcontroller.js";
import { authMiddleware, authorize } from "../middleware/authMiddleware.js";
const applicationRoutes = express.Router();
applicationRoutes.get("/admin/all", authMiddleware, authorize("admin"), getAllApplicantsForAdmin);
// User applies for a job
applicationRoutes.post("/apply/:id", authMiddleware, authorize("user"), applyJob);
// Company gets applicants for its own job
applicationRoutes.get("/company/:id/applicants", authMiddleware, authorize("company"), getApplicants);
applicationRoutes.patch("/company/:id/status", authMiddleware, authorize("company"), updateApplicationStatus);
// Admin gets applicants for any job
applicationRoutes.get("/admin/:id/applicants", authMiddleware, authorize("admin"), getApplicantsByAdmin);
// User gets all jobs
applicationRoutes.get("/user", authMiddleware, authorize("user"), getAppliedJobs);
export default applicationRoutes;
