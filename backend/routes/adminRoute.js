import express from "express";
import mongoose from "mongoose";
import food from "../models/foodModel.js";
import order from "../models/orderModel.js";
import users from "../models/userModel.js";
import coupon from "../models/couponModel.js";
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
router.get("/coupons", handle(async (req, res) =>
  res.json({ success: true, data: await coupon.find().sort({ createdAt: -1 }) })));

router.post("/coupons", handle(async (req, res) => {
  const { code, percent, minOrder, expires } = req.body;
  try {
    // a date stays valid until the end of that day in India
    await coupon.create({ code, percent, minOrder: minOrder || 0, expires: expires ? `${expires}T23:59:59+05:30` : undefined });
    res.status(201).json({ success: true });
  } catch (e) {
    if (e.code !== 11000 && e.name !== "ValidationError") throw e;
    res.status(400).json({ success: false, message: e.code === 11000 ? "That code already exists" : "Check the code, percent and date" });
  }
}));

router.patch("/coupons/:id", handle(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || typeof req.body.active !== "boolean")
    return res.status(400).json({ success: false, message: "Invalid change" });
  await coupon.findByIdAndUpdate(req.params.id, { active: req.body.active });
  res.json({ success: true });
}));

router.delete("/coupons/:id", handle(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid coupon" });
  await coupon.findByIdAndDelete(req.params.id);
  res.json({ success: true });
}));
// customers and sellers; admin accounts cannot be changed here
router.get("/accounts", handle(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const q = String(req.query.search || "").slice(0, 50).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = { isAdmin: { $ne: true }, isSeller: req.query.type === "seller" ? true : { $ne: true } };
  if (q) filter.$or = ["name", "email", "restaurantName"].map((k) => ({ [k]: new RegExp(q, "i") }));
  const [data, total] = await Promise.all([
    users.find(filter).select("name email phone restaurantName address sellerApproved suspended")
      .sort({ _id: -1 }).skip((page - 1) * 10).limit(10),
    users.countDocuments(filter),
  ]);
  res.json({ success: true, data, pages: Math.ceil(total / 10) || 1 });
}));

router.get("/accounts/:id/orders", handle(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid account" });
  const data = await order.find({ $and: [{ $or: [{ userId: id }, { "items.sellerId": id }] }, { $or: [{ payment: true }, { paymentMethod: "cod" }] }] })
    .select("amount status date paymentMethod items").sort({ date: -1 }).limit(20);
  res.json({ success: true, data });
}));

router.patch("/accounts/:id", handle(async (req, res) => {
  const update = {};
  for (const key of ["name", "phone", "restaurantName", "address"])
    if (typeof req.body[key] === "string" && req.body[key].length <= 200) update[key] = req.body[key].trim();
  for (const key of ["suspended", "sellerApproved"])
    if (typeof req.body[key] === "boolean") update[key] = req.body[key];
  if (!mongoose.isValidObjectId(req.params.id) || update.name === "" || !Object.keys(update).length)
    return res.status(400).json({ success: false, message: "Invalid change" });
  const found = await users.findOneAndUpdate({ _id: req.params.id, isAdmin: { $ne: true } }, update);
  res.status(found ? 200 : 404).json({ success: Boolean(found), message: found ? "Saved" : "Account not found" });
}));
export default router;
