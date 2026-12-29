
import express from "express";
import {authMiddleware,authorize} from "../middleware/authMiddleware.js";
import {getProfile,getResumes,updateProfile,getAdminUsers,getAdminUserStats,updateUserStatus,deleteAdminUser,getUserDashboard,changePassword} from "../controller/usercontroller.js";
import { resumeUpload } from "../middleware/UploadMiddleware.js";

const userRoutes = express.Router();
// Admin user management
userRoutes.get("/admin/users", authMiddleware, authorize("admin"), getAdminUsers);
userRoutes.get("/admin/users/stats", authMiddleware, authorize("admin"), getAdminUserStats);
userRoutes.patch("/admin/users/:id/status", authMiddleware, authorize("admin"), updateUserStatus);
// Get logged-in user's profile
userRoutes.get("/profile",authMiddleware,authorize("user"),getProfile);
userRoutes.get("/dashboard",authMiddleware,authorize("user"),getUserDashboard);
// Update profile and  resume
userRoutes.put("/profile",authMiddleware,authorize("user"),resumeUpload.single("resume"),updateProfile);
userRoutes.patch("/password", authMiddleware, authorize("user"), changePassword);
// Access a resume 
userRoutes.get("/resume/:id",authMiddleware,authorize("user", "company", "admin"),getResumes);

userRoutes.delete( "/admin/users/:id",authMiddleware,authorize("admin"),deleteAdminUser);

export default userRoutes;
