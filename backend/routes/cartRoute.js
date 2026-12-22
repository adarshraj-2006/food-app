import express from "express";
import { addToCart, removeFromCart, getCart, mergeCart } from "../controllers/cartController.js";
import authMiddleware from "../middleware/auth.js";

const cartRouter = express.Router();

cartRouter.post("/add", authMiddleware, addToCart);
cartRouter.post("/remove", authMiddleware, removeFromCart);
cartRouter.post("/merge", authMiddleware, mergeCart);
cartRouter.get("/get", authMiddleware, getCart);

export default cartRouter;
