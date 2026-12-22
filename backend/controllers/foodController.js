import { hiddenSellerIds } from "../utils/sellers.js";
import foodModel from "../models/foodModel.js";
import fs from "fs";
import { successResponse, errorResponse } from "../utils/response.js";

export const finalPrice = (f) => Math.round(f.price * (100 - (f.discount || 0))) / 100;

// Add food item
const addFood = async (req, res) => {
    try {
        // Handle optional image
        let image_filename = null;   // corrected
        if (req.file) {
            image_filename = req.file.filename;
        }
        if (!req.file) {
            return errorResponse(res, "Food image is required", 400);
        }


        const { name, description, price, category } = req.body;

        // Validate required fields
        if (!name || !description || !price || !category) {
            fs.unlink(req.file.path, () => { });
            return errorResponse(res, "All fields are required", 400);
        }

        // Validate price
        if (isNaN(price) || Number(price) <= 0) {
            fs.unlink(req.file.path, () => { });
            return errorResponse(res, "Price must be a positive number", 400);
        }

        // Create food document
        const food = new foodModel({
            name,
            description,
            price: Number(price),
            category,
            image: image_filename   // will be null if no file uploaded
        });

        await food.save();
        return successResponse(res, "Food Added", food, 201);

    } catch (error) {
        console.error("Add Food Error:", error);
        return errorResponse(res, "Error adding food item");
    }
};

// all food items
const listFood = async (req, res) => {
    try {
        const food = await foodModel.find({ available: { $ne: false }, sellerId: { $nin: await hiddenSellerIds() } });
        return successResponse(res, "Food items fetched", food.map((f) => ({ ...f.toObject(), price: finalPrice(f), originalPrice: f.price })));
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error fetching food items");
    }
}

// remove food item
const removeFood = async (req, res) => {
    try {
        const food = await foodModel.findById(req.body.id);
        if (!food) {
            return errorResponse(res, "Food item not found", 404);
        }

        // Remove image file if it exists
        if (food.image) {
            fs.unlink(`uploads/${food.image}`, () => { });
        }

        await foodModel.findByIdAndDelete(req.body.id);
        return successResponse(res, "Food Removed");
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error removing food item");
    }
}

export { addFood, listFood, removeFood };
