import express from "express";
import mongoose from "mongoose";
import food from "../models/foodModel.js";
import order from "../models/orderModel.js";
import auth from "../middleware/auth.js";
import adminAuth from "../middleware/adminAuth.js";

const router = express.Router();
router.use(auth, adminAuth);
const handle = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (e) { console.log(e); res.status(500).json({ success: false, message: "Something went wrong" }); }
};

// every dish, including hidden ones and sellers' dishes
router.get("/foods", handle(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const q = String(req.query.search || "").slice(0, 50).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = q ? { name: new RegExp(q, "i") } : {};
  const [data, total] = await Promise.all([
    food.find(filter).sort({ _id: -1 }).skip((page - 1) * 10).limit(10),
    food.countDocuments(filter),
  ]);
  res.json({ success: true, data, pages: Math.ceil(total / 10) || 1 });
}));

router.patch("/foods/:id", handle(async (req, res) => {
  const { price, available } = req.body, update = {};
  if (Number(price) > 0) update.price = Number(price);
  if (typeof available === "boolean") update.available = available;
  if (!mongoose.isValidObjectId(req.params.id) || !Object.keys(update).length)
    return res.status(400).json({ success: false, message: "Invalid change" });
  const found = await food.findByIdAndUpdate(req.params.id, update);
  res.status(found ? 200 : 404).json({ success: Boolean(found) });
}));

// online vs cash, split into received and pending
router.get("/payments", handle(async (req, res) => {
  const data = await order.aggregate([
    { $match: { status: { $ne: "Cancelled" }, $or: [{ payment: true }, { paymentMethod: "cod" }] } },
    { $group: { _id: { method: "$paymentMethod", paid: "$payment", test: "$testPayment" }, count: { $sum: 1 }, amount: { $sum: "$amount" } } },
  ]);
  res.json({ success: true, data });
}));
export default router;
