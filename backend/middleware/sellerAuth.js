import userModel from "../models/userModel.js";
import { errorResponse } from "../utils/response.js";

// use after authMiddleware
const sellerAuth = async (req, res, next) => {
    try {
        const user = await userModel.findById(req.userId);
        if (!user || !user.isSeller) return errorResponse(res, "Seller account required", 403);
        if (!user.sellerApproved) return errorResponse(res, "Your seller account is waiting for admin approval", 403);
        req.seller = user;
        next();
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Internal Server Error", 500);
    }
};

export default sellerAuth;
