// Usage: npm run make-admin -- you@example.com   (register that email on the website first)
import "dotenv/config";
import mongoose from "mongoose";
import userModel from "./models/userModel.js";

const email = process.argv[2];
if (!email) {
    console.log("Usage: npm run make-admin -- you@example.com");
    process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const user = await userModel.findOneAndUpdate({ email }, { isAdmin: true });
console.log(user ? `${email} is now an admin` : `No user found with ${email}`);
await mongoose.disconnect();
