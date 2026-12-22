import mongoose from "mongoose";
import userModel from "../models/userModel.js";
import { successResponse, errorResponse } from "../utils/response.js";

const FIELDS = ["firstName", "lastName", "email", "street", "city", "state", "zipcode", "country", "phone"];
const MAX_ADDRESSES = 5;

const listAddresses = async (req, res) => {
    try {
        const user = await userModel.findById(req.userId);
        if (!user) return errorResponse(res, "User not found", 404);
        return successResponse(res, "Addresses Fetched", user.addresses);
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error fetching addresses");
    }
};

const addAddress = async (req, res) => {
    try {
        const input = req.body.address || {};
        const valid = FIELDS.every((f) => typeof input[f] === "string" && input[f].trim() && input[f].length <= 120);
        if (!valid) return errorResponse(res, "Please fill in all address fields", 400);

        const user = await userModel.findById(req.userId);
        if (!user) return errorResponse(res, "User not found", 404);

        const address = Object.fromEntries(FIELDS.map((f) => [f, input[f].trim()]));
        const exists = user.addresses.some((a) => FIELDS.every((f) => a[f] === address[f]));
        if (!exists) {
            if (user.addresses.length >= MAX_ADDRESSES) {
                return errorResponse(res, `You can save up to ${MAX_ADDRESSES} addresses`, 400);
            }
            user.addresses.push(address);
            await user.save();
        }
        return successResponse(res, "Address Saved", user.addresses);
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error saving address");
    }
};

const removeAddress = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.body.addressId)) return errorResponse(res, "Invalid address", 400);
        const user = await userModel.findByIdAndUpdate(
            req.userId, { $pull: { addresses: { _id: req.body.addressId } } }, { new: true });
        if (!user) return errorResponse(res, "User not found", 404);
        return successResponse(res, "Address Removed", user.addresses);
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error removing address");
    }
};

export { listAddresses, addAddress, removeAddress };
