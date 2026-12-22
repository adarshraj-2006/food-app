import express from "express";
import authMiddleware from "../middleware/auth.js";
import sellerAuth from "../middleware/sellerAuth.js";
import uploadImage from "../middleware/uploadImage.js";
import { getSettings, saveSettings, setAvailability, setDiscount, getProfile, listMyFoods, addMyFood, updateMyFood, removeMyFood, listMyOrders, updateMyOrder, getMyStats } from "../controllers/sellerController.js";

const sellerRouter = express.Router();

sellerRouter.get("/me", authMiddleware, getProfile);

const seller = [authMiddleware, sellerAuth];
sellerRouter.get("/foods", seller, listMyFoods);
sellerRouter.post("/foods/add", seller, uploadImage, addMyFood);
sellerRouter.post("/foods/update", seller, updateMyFood);
sellerRouter.post("/foods/remove", seller, removeMyFood);
sellerRouter.post("/foods/discount", seller, setDiscount);
sellerRouter.post("/foods/availability", seller, setAvailability);
sellerRouter.get("/profile", seller, getSettings);
sellerRouter.post("/profile", seller, saveSettings);
sellerRouter.get("/orders", seller, listMyOrders);
sellerRouter.post("/orders/status", seller, updateMyOrder);
sellerRouter.get("/stats", seller, getMyStats);

export default sellerRouter;
