import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    cartData: { type: Object, default: {} },
    isAdmin: { type: Boolean, default: false },
    isSeller: { type: Boolean, default: false },
    suspended: { type: Boolean, default: false },
    sellerApproved: { type: Boolean, default: false },
    restaurantName: { type: String },
    phone: String,
    address: String,
    about: String,
    isOpen: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    addresses: [{
        firstName: String, lastName: String, email: String, street: String, city: String,
        state: String, zipcode: String, country: String, phone: String
    }]
}, { minimize: false });

const userModel = mongoose.models.user || mongoose.model("user", userSchema);

export default userModel;
