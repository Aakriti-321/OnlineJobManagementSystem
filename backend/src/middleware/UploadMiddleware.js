
import multer from "multer";
import path from "path";
import fs from "fs";

// Upload folders
const logoFolder = path.resolve("uploads", "company-logos");
const resumeFolder = path.resolve("uploads", "resumes");

// Create folders if they do not exist
fs.mkdirSync(logoFolder, { recursive: true });
fs.mkdirSync(resumeFolder, { recursive: true });

// Generate unique filenames
const generateFilename = (file) => {
    const ext = path.extname(file.originalname).toLowerCase();

    return `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
};

// Company logo storage
const logoStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, logoFolder);
    },

    filename: (req, file, cb) => {
        cb(null, generateFilename(file));
    }
});

// Resume storage
const resumeStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, resumeFolder);
    },

    filename: (req, file, cb) => {
        cb(null, generateFilename(file));
    }
});

// Validate company logo
const logoFileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    const allowedLogos = [".jpg", ".jpeg", ".png", ".webp"];

    if (
        !["logo", "companyLogo"].includes(file.fieldname) ||
        !allowedLogos.includes(ext)
    ) {
        return cb(
            new Error("Logo must be JPG, JPEG, PNG, or WEBP")
        );
    }

    cb(null, true);
};

// Validate resume
const resumeFileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (file.fieldname !== "resume" || ext !== ".pdf") {
        return cb(new Error("Resume must be a PDF file."));
    }

    cb(null, true);
};

// Company logo upload: 5 MB maximum
export const upload = multer({
    storage: logoStorage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter: logoFileFilter
});

// Resume upload: 2 MB maximum
export const resumeUpload = multer({
    storage: resumeStorage,
    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1
    },
    fileFilter: resumeFileFilter
});
