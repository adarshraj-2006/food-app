import express from "express";
import { listPeople, loginUser, registerUser, listUsers, setSellerApproval } from "../controllers/userController.js";
import { listAddresses, addAddress, removeAddress } from "../controllers/addressController.js";
import authMiddleware from "../middleware/auth.js";
import adminAuth from "../middleware/adminAuth.js";

const userRouter = express.Router();

userRouter.get("/addresses", authMiddleware, listAddresses);
userRouter.post("/addresses/add", authMiddleware, addAddress);
userRouter.post("/addresses/remove", authMiddleware, removeAddress);
userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);
userRouter.get("/list", authMiddleware, adminAuth, listUsers);

userRouter.post("/seller-approval", authMiddleware, adminAuth, setSellerApproval);

userRouter.get("/people", authMiddleware, adminAuth, listPeople);

export default userRouter;
