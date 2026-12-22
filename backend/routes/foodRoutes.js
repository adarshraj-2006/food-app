import express from "express";
import { addFood, listFood, removeFood } from "../controllers/foodController.js";
import uploadImage from "../middleware/uploadImage.js";
import authMiddleware from "../middleware/auth.js";
import adminAuth from "../middleware/adminAuth.js";

const foodRouter = express.Router();

// Public route
foodRouter.get("/list", listFood);

// Admin only routes
foodRouter.post("/add", authMiddleware, adminAuth, uploadImage, addFood);
foodRouter.post("/remove", authMiddleware, adminAuth, removeFood);

export default foodRouter;