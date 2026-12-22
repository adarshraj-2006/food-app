import express from "express";
import mongoose from "mongoose";
import users from "../models/userModel.js";
import food from "../models/foodModel.js";
import auth from "../middleware/auth.js";
import adminAuth from "../middleware/adminAuth.js";

const Popup = mongoose.models.popup || mongoose.model("popup", new mongoose.Schema(
  { title: String, message: String, active: Boolean }, { timestamps: true }));
const router = express.Router();
const handle = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (error) { console.log(error); res.status(500).json({ success: false, message: "Something went wrong" }); }
};

router.get("/restaurants", handle(async (req, res) => {
  const sellers = await users.find({ isSeller: true, sellerApproved: true, isOpen: { $ne: false } }).lean();
  const data = await Promise.all(sellers.map(async (s) => ({
    id: String(s._id), name: s.restaurantName, about: s.about, address: s.address,
    dishes: await food.countDocuments({ sellerId: String(s._id), available: { $ne: false } }),
  })));
  res.json({ success: true, data });
}));

router.get("/popup", handle(async (req, res) =>
  res.json({ success: true, data: await Popup.findOne().lean() })));

router.post("/popup", auth, adminAuth, handle(async (req, res) => {
  const { title, message, active } = req.body;
  if (typeof title !== "string" || typeof message !== "string" || typeof active !== "boolean" ||
      !title.trim() || title.length > 80 || message.length > 300)
    return res.status(400).json({ success: false, message: "Add a title (up to 80 characters) and a message up to 300" });
  await Popup.findOneAndUpdate({}, { title, message, active }, { upsert: true });
  res.json({ success: true });
}));

export default router;
