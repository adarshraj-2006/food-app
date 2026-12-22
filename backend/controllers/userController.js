import mongoose from "mongoose";
import userModel from "../models/userModel.js";
import orderModel from "../models/orderModel.js";
import foodModel from "../models/foodModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";
import { successResponse, errorResponse } from "../utils/response.js";

const createToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// login user
const loginUser = async (req, res) => {
    const { email, password } = req.body;
    try {
        if (typeof email !== "string" || typeof password !== "string") {
            return errorResponse(res, "Email and password are required", 400);
        }
        // exact match first, then ignore capital letters (phones often capitalise the first one)
        const cleanEmail = email.trim();
        const user = await userModel.findOne({ email: cleanEmail }) ||
            await userModel.findOne({ email: cleanEmail }).collation({ locale: "en", strength: 2 });

        if (!user) {
            return errorResponse(res, "User doesn't exist", 404);
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return errorResponse(res, "Invalid credentials", 401);
        }

        if (user.suspended) return errorResponse(res, "Your account is suspended", 403);
        const token = createToken(user._id);
        const responseData = {
            token,
            isAdmin: Boolean(user.isAdmin), // Added at top level for easier access
            user: {
                name: user.name,
                email: user.email,
                id: user._id,
                isAdmin: Boolean(user.isAdmin),
                isSeller: Boolean(user.isSeller)
            }
        };
        return successResponse(res, "Login Successful", responseData);

    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error logging in: " + error.message);
    }
}

// register user
const registerUser = async (req, res) => {
    const { name, password, email } = req.body;
    try {
        if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
            return errorResponse(res, "Name, email and password are required", 400);
        }
        // checking if user already exists
        const exists = await userModel.findOne({ email });
        if (exists) {
            return errorResponse(res, "User already exists", 400);
        }

        // validating email format & strong password
        if (!validator.isEmail(email)) {
            return errorResponse(res, "Please enter a valid email", 400);
        }

        if (password.length < 8) {
            return errorResponse(res, "Please enter a strong password (min 8 chars)", 400);
        }

        // hashing user password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const isSeller = req.body.role === "seller";
        const restaurantName = typeof req.body.restaurantName === "string" ? req.body.restaurantName.trim() : "";
        if (isSeller && (restaurantName.length < 2 || restaurantName.length > 60)) {
            return errorResponse(res, "Please enter your restaurant name", 400);
        }

        const newUser = new userModel({
            isSeller,
            restaurantName: isSeller ? restaurantName : undefined,
            name: name,
            email: email,
            password: hashedPassword
        });

        const user = await newUser.save();
        const token = createToken(user._id);
        return successResponse(res, "Registration Successful", { token, user: { name: user.name, email: user.email, id: user._id, isSeller } }, 201);

    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error registering user");
    }
}

const listUsers = async (req, res) => {
    try {
        const users = await userModel.find({}).select("-password -addresses");
        res.json({ success: true, data: users });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
}

// admin approves or blocks a seller
const setSellerApproval = async (req, res) => {
    try {
        const { sellerId, approved } = req.body;
        if (!mongoose.isValidObjectId(sellerId) || typeof approved !== "boolean") {
            return errorResponse(res, "Invalid request", 400);
        }
        const seller = await userModel.findOneAndUpdate({ _id: sellerId, isSeller: true }, { sellerApproved: approved });
        if (!seller) return errorResponse(res, "Seller not found", 404);
        return successResponse(res, approved ? "Seller Approved" : "Seller Blocked");
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error updating seller");
    }
}

// customers and sellers with their details, for the admin
const listPeople = async (req, res) => {
    try {
        const [users, orders, foods] = await Promise.all([
            userModel.find({ isAdmin: { $ne: true } }).select("-password -cartData").lean(),
            orderModel.find({ $or: [{ payment: true }, { paymentMethod: "cod" }] }).lean(),
            foodModel.find().lean()
        ]);
        return successResponse(res, "People", users.map((u) => {
            const id = String(u._id), seller = Boolean(u.isSeller);
            const mine = orders.filter((o) => seller ? o.items.some((i) => i.sellerId === id) : o.userId === id);
            const amount = mine.filter((o) => o.payment).reduce((t, o) => t + (seller
                ? o.items.filter((i) => i.sellerId === id && i.status !== "Cancelled").reduce((a, i) => a + i.price * i.quantity, 0)
                : o.amount), 0);
            return { id, seller, name: u.name, email: u.email, restaurant: u.restaurantName, approved: u.sellerApproved,
                phone: u.addresses?.[0]?.phone, city: u.addresses?.[0]?.city, orders: mine.length, amount,
                dishes: foods.filter((f) => f.sellerId === id).length };
        }));
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error loading people");
    }
}

export { listPeople, loginUser, registerUser, listUsers, setSellerApproval };
