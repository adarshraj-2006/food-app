// Usage: npm run reset-admin -- you@example.com "NewPassword123"
// Sets a new password and admin access. Creates the account if it does not exist.
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import validator from "validator";
import userModel from "./models/userModel.js";

const email = (process.argv[2] || "").trim();
const password = process.argv[3] || "";
if (!validator.isEmail(email) || password.length < 8) {
    console.log('Usage: npm run reset-admin -- you@example.com "NewPassword123" (min 8 characters)');
    process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const hashed = await bcrypt.hash(password, 10);
let user = await userModel.findOne({ email }) ||
    await userModel.findOne({ email }).collation({ locale: "en", strength: 2 });

if (user) {
    await userModel.updateOne({ _id: user._id }, { password: hashed, isAdmin: true, suspended: false });
    console.log(`Password reset. Log in with: ${user.email}`);
} else {
    await userModel.create({ name: "Admin", email, password: hashed, isAdmin: true });
    console.log(`New admin created: ${email}`);
}
await mongoose.disconnect();
