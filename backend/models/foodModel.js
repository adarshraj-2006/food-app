import mongoose from "mongoose";

const foodSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String,  },
    price: { type: Number, required: true },
    image: { type: String, required: true}, // optional
    category: { type: String, required: true },
    // empty for dishes added by the admin
    sellerId: { type: String, default: null },
    sellerName: { type: String },
    available: { type: Boolean, default: true },
    discount: { type: Number, default: 0, min: 0, max: 90 }
});

const foodModel =
    mongoose.models.food || mongoose.model("food", foodSchema);

export default foodModel;
