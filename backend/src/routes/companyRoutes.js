
import express from "express";

import {
    getCompanies,
    getCompaniesForAdmin,
    getCompanyDashboard,
    addCompany,
    deleteCompany,
    updateCompanyProfile,
      updateCompanyByAdmin
} from "../controller/companycontroller.js";

import {
    authMiddleware,
    authorize
} from "../middleware/authMiddleware.js";

import { upload } from "../middleware/UploadMiddleware.js";

const companyRoutes = express.Router();

// Company dashboard
companyRoutes.get(
    "/dashboard",
    authMiddleware,
    authorize("company"),
    getCompanyDashboard
);

// Update company profile and upload logo
companyRoutes.put(
    "/profile",
    authMiddleware,
    authorize("company"),
    upload.single("companyLogo"),
    updateCompanyProfile
);

// Get all companies
companyRoutes.get("/", getCompanies);

// Get companies for admin
companyRoutes.get(
    "/admin/all",
    authMiddleware,
    authorize("admin"),
    getCompaniesForAdmin
);

// Add a company
companyRoutes.post(
    "/",
    authMiddleware,
    authorize("company"),
    upload.single("logo"),
    addCompany
);

// Delete company
companyRoutes.delete(
    "/:id",
    authMiddleware,
    authorize("admin"),
    deleteCompany
);
// Admin: Update company
companyRoutes.put(
    "/admin/:id",
    authMiddleware,
    authorize("admin"),
    upload.single("logo"),
    updateCompanyByAdmin
);

export default companyRoutes;
