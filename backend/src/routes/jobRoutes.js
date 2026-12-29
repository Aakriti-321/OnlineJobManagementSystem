import express from "express";
import { createjob, getAllJobs, getDashboardStats, getJobsByAdmin, getAllJobsForAdmin, reviewJob, getJobById, updateJob, deleteJob, closeJob, adminDeleteJob, adminUpdateJob, getRecommendedJobs } from "../controller/jobcontroller.js";
import { authMiddleware, authorize } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/UploadMiddleware.js";
import {
    getCompanyJobsForApplications
} from "../controller/jobcontroller.js";

const jobRoutes = express.Router();

// Public routes
jobRoutes.get("/", getAllJobs);
jobRoutes.get("/recommended", authMiddleware, authorize("user"), getRecommendedJobs);
jobRoutes.get("/admin/dashboard", authMiddleware, authorize("admin"), getDashboardStats);
jobRoutes.get("/admin/pending", authMiddleware, authorize("admin"), getJobsByAdmin);
jobRoutes.get("/admin/all", authMiddleware, authorize("admin"), getAllJobsForAdmin);
jobRoutes.get("/:id", getJobById);

// Company routes
jobRoutes.post(
    "/",
    authMiddleware,
    authorize("company"),
    createjob
);
jobRoutes.put("/:id", authMiddleware, authorize("company"), upload.single("companyLogo"), updateJob);
jobRoutes.delete("/:id", authMiddleware, authorize("company"), deleteJob);
jobRoutes.patch("/close/:id", authMiddleware, authorize("company"), closeJob);
jobRoutes.get(
    "/company/applications",
    authMiddleware,
    authorize("company"),
    getCompanyJobsForApplications
);

// Admin routes
jobRoutes.delete("/admin/:id", authMiddleware, authorize("admin"), adminDeleteJob);
jobRoutes.patch("/admin/review/:jobId", authMiddleware, authorize("admin"), reviewJob);
jobRoutes.put("/admin/:id", authMiddleware, authorize("admin"), upload.single("companyLogo"), adminUpdateJob);

export default jobRoutes;