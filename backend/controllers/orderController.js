import mongoose from "mongoose";
import { hiddenSellerIds } from "../utils/sellers.js";
import { couponDiscount } from "../models/couponModel.js";
import foodModel from "../models/foodModel.js";
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import { createRazorpayOrder } from "../services/razorpayService.js";
import { successResponse, errorResponse } from "../utils/response.js";
import { DELIVERY_CHARGE, PLATFORM_FEE, ORDER_STATUSES } from "../config/constants.js";
import { finalPrice } from "./foodController.js";
import crypto from "crypto";

// place order from frontend
// The browser only says which dishes and how many. Prices come from the database.
const placeOrder = async (req, res) => {
    try {
        const { items, address } = req.body;
        const cod = req.body.paymentMethod === "cod";

        if (!Array.isArray(items) || items.length === 0 || !address || typeof address !== "object") {
            return errorResponse(res, "Items and address are required", 400);
        }

        const valid = items.every((item) =>
            item && mongoose.isValidObjectId(item._id) &&
            Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 50);
        if (!valid) {
            return errorResponse(res, "Invalid items in order", 400);
        }

        const foods = await foodModel.find({ _id: { $in: items.map((item) => item._id) } });
        const hidden = await hiddenSellerIds();
        const orderItems = [];
        for (const item of items) {
            const food = foods.find((f) => String(f._id) === String(item._id));
            if (!food || food.available === false || hidden.includes(food.sellerId)) {
                return errorResponse(res, "A dish in your cart is no longer available", 400);
            }
            orderItems.push({
                _id: String(food._id),
                name: food.name,
                price: finalPrice(food),
                image: food.image,
                sellerId: food.sellerId || null,
                sellerName: food.sellerName,
                status: "Food Processing",
                quantity: item.quantity
            });
        }

        const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const code = req.body.coupon;
        const discount = code ? await couponDiscount(code, subtotal) : 0;
        if (discount === null) return errorResponse(res, "That coupon cannot be used on this order", 400);
        const amount = Math.round((subtotal - discount + DELIVERY_CHARGE + PLATFORM_FEE) * 100) / 100;

        const test = !cod && process.env.PAYMENT_TEST_MODE === "true";
        const razorpayOrder = cod || test ? null : await createRazorpayOrder(amount);

        const newOrder = new orderModel({
            userId: req.userId,
            items: orderItems,
            amount,
            discount,
            coupon: discount ? code.trim().toUpperCase() : undefined,
            address,
            razorpayOrderId: razorpayOrder?.id,
            paymentMethod: cod ? "cod" : "online",
            payment: test,
            testPayment: test
        });
        await newOrder.save();

        if (cod || test) {
            await userModel.findByIdAndUpdate(req.userId, { cartData: {} });
            return successResponse(res, "Order Placed", { test, db_order_id: newOrder._id, total: amount }, 201);
        }

        return successResponse(res, "Order Created", {
            key_id: process.env.RAZORPAY_KEY_ID,
            order_id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            db_order_id: newOrder._id,
            total: amount
        }, 201);

    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error placing order");
    }
}

// confirm a payment made by the logged-in user
const verifyOrder = async (req, res) => {
    const { orderId, razorpay_payment_id, razorpay_signature } = req.body;
    try {
        if (!mongoose.isValidObjectId(orderId) ||
            typeof razorpay_payment_id !== "string" || typeof razorpay_signature !== "string") {
            return errorResponse(res, "Invalid payment details", 400);
        }

        const order = await orderModel.findOne({ _id: orderId, userId: req.userId });
        if (!order || !order.razorpayOrderId) {
            return errorResponse(res, "Order not found", 404);
        }

        // Use the Razorpay order id saved on this order, not one sent by the browser
        const expected = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${order.razorpayOrderId}|${razorpay_payment_id}`)
            .digest("hex");

        const a = Buffer.from(expected);
        const b = Buffer.from(razorpay_signature);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            return errorResponse(res, "Invalid Signature", 400);
        }

        await orderModel.findByIdAndUpdate(orderId, { payment: true });
        await userModel.findByIdAndUpdate(req.userId, { cartData: {} });
        return successResponse(res, "Paid");
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error verifying order");
    }
}

// user orders for frontend
const userOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({ userId: req.userId, $or: [{ payment: true }, { paymentMethod: "cod" }] }).sort({ date: -1 });
        return successResponse(res, "Orders Fetched", orders);
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error fetching user orders");
    }
}

// listing orders for admin panel
const listOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({});
        return successResponse(res, "All Orders Fetched", orders);
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error fetching all orders");
    }
}

// api for updating order status
const updateStatus = async (req, res) => {
    try {
        const { orderId, status } = req.body;
        if (!mongoose.isValidObjectId(orderId) || !ORDER_STATUSES.includes(status)) {
            return errorResponse(res, "Invalid order or status", 400);
        }
        const order = await orderModel.findById(orderId);
        if (!order) {
            return errorResponse(res, "Order not found", 404);
        }
        const items = order.items.map((item) => ({ ...item, status }));
        await orderModel.findByIdAndUpdate(orderId, { status, items });
        if (status === "Delivered" && order.paymentMethod === "cod") await orderModel.findByIdAndUpdate(orderId, { payment: true });
        return successResponse(res, "Status Updated");
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Error updating status");
    }
}

export { placeOrder, verifyOrder, userOrders, listOrders, updateStatus };
