import fs from "fs";
import mongoose from "mongoose";
import foodModel from "../models/foodModel.js";
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import { ORDER_STATUSES } from "../config/constants.js";
import { overallStatus } from "../utils/orderStatus.js";
import { successResponse, errorResponse } from "../utils/response.js";

const handle = (fn) => async (req, res) => {
    try {
        await fn(req, res);
    } catch (error) {
        console.log(error);
        return errorResponse(res, "Something went wrong");
    }
};

const readDish = (body) => {
    const { name, description, price, category } = body;
    const text = [name, description, category].every((v) => typeof v === "string" && v.trim() && v.length <= 300);
    if (!text || !(Number(price) > 0)) return null;
    return { name: name.trim(), description: description.trim(), category: category.trim(), price: Number(price) };
};

const ownItems = (order, sellerId) => order.items.filter((item) => item.sellerId === sellerId);

const paidOrders = (sellerId) => orderModel.find({ $or: [{ payment: true }, { paymentMethod: "cod" }], "items.sellerId": sellerId });

// works before approval, so the dashboard can show "waiting"
const getProfile = handle(async (req, res) => {
    const user = await userModel.findById(req.userId);
    if (!user || !user.isSeller) return errorResponse(res, "Seller account required", 403);
    return successResponse(res, "Seller", { restaurantName: user.restaurantName, approved: user.sellerApproved });
});

const listMyFoods = handle(async (req, res) => {
    return successResponse(res, "Menu", await foodModel.find({ sellerId: req.userId }));
});

const addMyFood = handle(async (req, res) => {
    const dish = readDish(req.body);
    if (!req.file || !dish) {
        if (req.file) fs.unlink(req.file.path, () => { });
        return errorResponse(res, "Image, name, description, category and price are required", 400);
    }
    await foodModel.create({
        ...dish,
        image: req.file.filename,
        sellerId: req.userId,
        sellerName: req.seller.restaurantName
    });
    return successResponse(res, "Dish Added", null, 201);
});

const updateMyFood = handle(async (req, res) => {
    const dish = readDish(req.body);
    if (!dish || !mongoose.isValidObjectId(req.body.id)) return errorResponse(res, "Invalid dish details", 400);
    const food = await foodModel.findOneAndUpdate({ _id: req.body.id, sellerId: req.userId }, dish);
    if (!food) return errorResponse(res, "Dish not found", 404);
    return successResponse(res, "Dish Updated");
});

const removeMyFood = handle(async (req, res) => {
    if (!mongoose.isValidObjectId(req.body.id)) return errorResponse(res, "Invalid dish", 400);
    const food = await foodModel.findOneAndDelete({ _id: req.body.id, sellerId: req.userId });
    if (!food) return errorResponse(res, "Dish not found", 404);
    if (food.image) fs.unlink(`uploads/${food.image}`, () => { });
    return successResponse(res, "Dish Removed");
});

// a seller sees only their own dishes, and only what is needed to deliver them
const listMyOrders = handle(async (req, res) => {
    const orders = await paidOrders(req.userId);
    const data = orders
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map((order) => {
            const items = ownItems(order, req.userId);
            const { firstName, lastName, street, city, state, zipcode, phone } = order.address || {};
            return {
                id: String(order._id),
                date: order.date,
                items,
                amount: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
                status: items[0]?.status || order.status,
                paymentMethod: order.paymentMethod,
                paid: order.payment,
                address: { firstName, lastName, street, city, state, zipcode, phone }
            };
        });
    return successResponse(res, "Orders", data);
});

const updateMyOrder = handle(async (req, res) => {
    const { orderId, status } = req.body;
    if (!mongoose.isValidObjectId(orderId) || !ORDER_STATUSES.includes(status)) {
        return errorResponse(res, "Invalid order or status", 400);
    }
    const filter = { _id: orderId, $or: [{ payment: true }, { paymentMethod: "cod" }], "items.sellerId": req.userId };
    const result = await orderModel.updateOne(filter,
        { $set: { "items.$[mine].status": status } },
        { arrayFilters: [{ "mine.sellerId": req.userId }] });
    if (!result.matchedCount) return errorResponse(res, "Order not found", 404);

    const order = await orderModel.findById(orderId);
    const overall = overallStatus(order.items, order.status);
    const paid = overall === "Delivered" && order.paymentMethod === "cod" ? { payment: true } : {};
    await orderModel.findByIdAndUpdate(orderId, { status: overall, ...paid });
    return successResponse(res, "Status Updated");
});

const getMyStats = handle(async (req, res) => {
    const orders = await paidOrders(req.userId);
    const day = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const sold = {};
    const week = Array.from({ length: 7 }, (_, i) => ({ date: day(Date.now() - (6 - i) * 86400000), amount: 0 }));
    let totalSales = 0, todaySales = 0, activeOrders = 0;

    for (const order of orders) {
        const items = ownItems(order, req.userId).filter((i) => (i.status || order.status) !== "Cancelled");
        const amount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
        // cash orders count as sales only after payment on delivery
        if (order.payment) {
            totalSales += amount;
            const slot = week.find((w) => w.date === day(order.date));
            if (slot) slot.amount += amount;
            if (day(order.date) === day(Date.now())) todaySales += amount;
        }
        if (items.some((i) => (i.status || order.status) !== "Delivered")) activeOrders += 1;
        for (const item of items) sold[item.name] = (sold[item.name] || 0) + item.quantity;
    }

    return successResponse(res, "Stats", {
        totalSales,
        week,
        todaySales,
        activeOrders,
        menuItems: await foodModel.countDocuments({ sellerId: req.userId }),
        topFoods: Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5)
            .map(([name, quantity]) => ({ name, quantity }))
    });
});

const setDiscount = handle(async (req, res) => {
    const { id } = req.body, discount = Number(req.body.discount);
    if (!mongoose.isValidObjectId(id) || !(discount >= 0 && discount <= 90)) return errorResponse(res, "Discount must be 0 to 90", 400);
    const food = await foodModel.findOneAndUpdate({ _id: id, sellerId: req.userId }, { discount });
    if (!food) return errorResponse(res, "Dish not found", 404);
    return successResponse(res, "Discount Saved");
});

const setAvailability = handle(async (req, res) => {
    const { id, available } = req.body;
    if (!mongoose.isValidObjectId(id) || typeof available !== "boolean") return errorResponse(res, "Invalid request", 400);
    const food = await foodModel.findOneAndUpdate({ _id: id, sellerId: req.userId }, { available });
    if (!food) return errorResponse(res, "Dish not found", 404);
    return successResponse(res, "Saved");
});

const getSettings = handle(async (req, res) => {
    const { restaurantName, phone, address, about, isOpen } = req.seller;
    return successResponse(res, "Profile", { restaurantName, phone, address, about, isOpen });
});

const saveSettings = handle(async (req, res) => {
    const update = {};
    for (const key of ["restaurantName", "phone", "address", "about"]) {
        const value = req.body[key];
        if (typeof value === "string" && value.length <= 300) update[key] = value.trim();
    }
    if (update.restaurantName === "") return errorResponse(res, "Restaurant name is required", 400);
    if (typeof req.body.isOpen === "boolean") update.isOpen = req.body.isOpen;
    await userModel.findByIdAndUpdate(req.userId, update);
    return successResponse(res, "Saved");
});

export { getSettings, saveSettings, setAvailability, setDiscount, getProfile, listMyFoods, addMyFood, updateMyFood, removeMyFood, listMyOrders, updateMyOrder, getMyStats };
