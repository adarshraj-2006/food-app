import express from "express";
import { addFood, listFood, removeFood } from "../controllers/foodController.js";
import multer from "multer";
import crypto from "crypto";
import authMiddleware from "../middleware/auth.js";
import adminAuth from "../middleware/adminAuth.js";

const foodRouter = express.Router();

// Image Storage Engine: images only, max 2 MB, random file names
const IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const storage = multer.diskStorage({
  destination: "uploads",
  filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}${IMAGE_TYPES[file.mimetype]}`)
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    IMAGE_TYPES[file.mimetype] ? cb(null, true) : cb(new Error("Only JPG, PNG or WEBP images are allowed"))
});

const uploadImage = (req, res, next) =>
  upload.single("image")(req, res, (error) =>
    error ? res.status(400).json({ success: false, message: error.message }) : next());


// Public route
foodRouter.get("/list", listFood);

// Admin only routes
foodRouter.post("/add", authMiddleware, adminAuth, uploadImage, addFood);
foodRouter.post("/remove", authMiddleware, adminAuth, removeFood);

export default foodRouter;