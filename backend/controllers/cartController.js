import mongoose from "mongoose";
import userModel from "../models/userModel.js";
import { successResponse, errorResponse } from "../utils/response.js";

// add items to user cart
const addToCart = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.body.itemId)) {
            return errorResponse(res, "Invalid item", 400);
        }
        let userData = await userModel.findById(req.body.userId);
        if (!userData) {
            return errorResponse(res, "User not found", 404);
        }
        let cartData = userData.cartData;
        if (!cartData[req.body.itemId]) {
            cartData[req.body.itemId] = 1;
        }
        else {
            cartData[req.body.itemId] += 1;
        }
        await userModel.findByIdAndUpdate(req.body.userId, { cartData });
        return successResponse(res, "Added To Cart");
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error adding to cart");
    }
}

// remove items from user cart
const removeFromCart = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.body.itemId)) {
            return errorResponse(res, "Invalid item", 400);
        }
        let userData = await userModel.findById(req.body.userId);
        if (!userData) {
            return errorResponse(res, "User not found", 404);
        }
        let cartData = userData.cartData;
        if (cartData[req.body.itemId] > 0) {
            cartData[req.body.itemId] -= 1;
        }
        await userModel.findByIdAndUpdate(req.body.userId, { cartData });
        return successResponse(res, "Removed From Cart");
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error removing from cart");
    }
}

// fetch user cart data
const getCart = async (req, res) => {
    try {
        let userData = await userModel.findById(req.body.userId);
        if (!userData) {
            return errorResponse(res, "User not found", 404);
        }
        let cartData = userData.cartData;
        return successResponse(res, "Cart Fetched", cartData);
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error fetching cart");
    }
}

// add the items picked before login to the saved cart
const mergeCart = async (req, res) => {
    try {
        const userData = await userModel.findById(req.userId);
        if (!userData) {
            return errorResponse(res, "User not found", 404);
        }
        const cartData = userData.cartData || {};
        for (const [itemId, quantity] of Object.entries(req.body.items || {})) {
            if (mongoose.isValidObjectId(itemId) && Number.isInteger(quantity) && quantity > 0) {
                cartData[itemId] = Math.min((cartData[itemId] || 0) + quantity, 50);
            }
        }
        await userModel.findByIdAndUpdate(req.userId, { cartData });
        return successResponse(res, "Cart Merged", cartData);
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error merging cart");
    }
}

export { addToCart, removeFromCart, getCart, mergeCart };
