import express from "express";
import { authMiddleware, authorize } from "../middleware/authMiddleware.js";
import { getSavedJobs, toggleSaveJob, saveJob, removeSavedJob } from "../controller/savedjobcontroller.js";
const router = express.Router();
// Get all saved jobs
router.get("/", authMiddleware, authorize("user"), getSavedJobs);

// Save or unsave a job
router.post("/job/:jobId", authMiddleware, authorize("user"), toggleSaveJob);
router.put("/job/:jobId", authMiddleware, authorize("user"), saveJob);
router.delete("/job/:jobId", authMiddleware, authorize("user"), removeSavedJob);

export default router;
