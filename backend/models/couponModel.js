import mongoose from "mongoose";

const couponModel = mongoose.models.coupon || mongoose.model("coupon", new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true, match: /^[A-Z0-9]{3,20}$/ },
  percent: { type: Number, required: true, min: 1, max: 90 },
  minOrder: { type: Number, default: 0, min: 0 },
  expires: Date,
  active: { type: Boolean, default: true },
}, { timestamps: true }));

// returns the rupee discount, or null when the coupon cannot be used
export const couponDiscount = async (code, subtotal) => {
  if (typeof code !== "string") return null;
  const c = await couponModel.findOne({ code: code.trim().toUpperCase(), active: true });
  if (!c || subtotal < c.minOrder || (c.expires && c.expires < new Date())) return null;
  return Math.round(subtotal * c.percent) / 100;
};
export default couponModel;
