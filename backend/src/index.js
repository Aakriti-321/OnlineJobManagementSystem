import cors from "cors";
import pool from "./db/db.js";
import cookieParser from "cookie-parser";
import path from "path";
import express from "express";
import multer from "multer";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import savedJobRoutes from "./routes/savedjobRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import { closeExpiredJobs } from "./utils/jobDeadline.js";

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json());
app.use(cookieParser());
app.use(cors());

app.use( "/uploads/company-logos",express.static(path.resolve("uploads", "company-logos")));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/application", applicationRoutes);
app.use("/api/savedjobs", savedJobRoutes);
app.use("/api/categories", categoryRoutes);

// Global error handler
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
            const message = error.field === "resume"
                ? "The resume exceeds the 2 MB limit."
                : "The uploaded image exceeds the 5 MB limit.";

            return res.status(413).json({
                success: false,
                message
            });
        }

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    if (
        error.message === "Resume must be a PDF file." ||
        error.message === "Logo must be JPG, JPEG, PNG, or WEBP"
    ) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    console.error("Unhandled API error:", error);

    return res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// Automatically close expired jobs
const expireJobs = async () => {
    try {
        const closedCount = await closeExpiredJobs();

        if (closedCount > 0) {
            console.log(`${closedCount} expired job(s) closed.`);
        }
    } catch (error) {
        console.error("Could not close expired jobs:", error);
    }
};

// Start only after PostgreSQL accepts the configured credentials.
try {
    await pool.query("SELECT 1");
    console.log("Database connected successfully.");
    await expireJobs();
    const expirationTimer = setInterval(expireJobs, 60 * 60 * 1000);
    expirationTimer.unref();
    app.listen(port, () => console.log(`Server running at port ${port}`));
} catch (error) {
    console.error(error.code === "28P01"
        ? "PostgreSQL rejected the password. Run npm run configure-db from the backend folder."
        : `Could not connect to PostgreSQL (${error.code || "connection error"}). Check DB_HOST, DB_PORT and DB_DATABASE in backend/.env.`);
    await pool.end();
    process.exitCode = 1;
}
