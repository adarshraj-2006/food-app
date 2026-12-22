// Add: node seedRestaurants.js <password>     Remove: node seedRestaurants.js --remove
import "dotenv/config";
import fs from "fs";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import users from "./models/userModel.js";
import food from "./models/foodModel.js";

const shops = [
  ["Test Spice Garden", "test1@example.test", "North Indian and pure veg", "Boring Road, Patna", [["Paneer Salad", 160, "Salad", 1], ["Veg Thali", 220, "Pure Veg", 13], ["Veg Rolls", 120, "Rolls", 5]]],
  ["Test Wok House", "test2@example.test", "Noodles and pasta", "Kankarbagh, Patna", [["Hakka Noodles", 150, "Noodles", 29], ["Creamy Pasta", 190, "Pasta", 25], ["Spring Rolls", 130, "Rolls", 6]]],
  ["Test Sweet Corner", "test3@example.test", "Cakes and desserts", "Bailey Road, Patna", [["Butterscotch Cake", 320, "Cake", 21], ["Ice Cream Cup", 90, "Deserts", 9], ["Grilled Sandwich", 110, "Sandwich", 14]]],
];
const emails = shops.map((s) => s[1]);
const arg = process.argv[2] || "";
if (arg !== "--remove" && arg.length < 8) { console.log("Give a password of at least 8 characters, or --remove"); process.exit(1); }

await mongoose.connect(process.env.MONGODB_URI);
const old = await users.find({ email: { $in: emails } });
await food.deleteMany({ sellerId: { $in: old.map((u) => String(u._id)) } });
await users.deleteMany({ _id: { $in: old.map((u) => u._id) } });
if (arg !== "--remove") {
  fs.mkdirSync("uploads", { recursive: true });
  const password = await bcrypt.hash(arg, 10);
  for (const [restaurantName, email, about, address, dishes] of shops) {
    const seller = await users.create({ name: restaurantName, email, password, isSeller: true, sellerApproved: true, restaurantName, about, address });
    for (const [name, price, category, n] of dishes) {
      const image = `test_food_${n}.png`;
      fs.copyFileSync(`../frontend/src/assets/food_${n}.png`, `uploads/${image}`);
      await food.create({ name, price, category, image, description: `${name} from ${restaurantName} (test data)`, sellerId: String(seller._id), sellerName: restaurantName });
    }
  }
}
console.log(arg === "--remove" ? "Test restaurants removed" : `Added: ${emails.join(", ")}`);
await mongoose.disconnect();
