import userModel from "../models/userModel.js";
import foodModel from "../models/foodModel.js";
import orderModel from "../models/orderModel.js";

// calendar day in India, e.g. 2026-12-22
const dayKey = (date) => new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const getDashboardStats = async (req, res) => {
    try {
        const users = await userModel.countDocuments({});
        const foods = await foodModel.countDocuments({});
        // only paid orders count as orders and sales
        const paid = await orderModel.find({ payment: true });
        const totalSales = paid.reduce((sum, order) => sum + order.amount, 0);

        const salesByDay = [];
        for (let i = 6; i >= 0; i--) {
            const date = dayKey(Date.now() - i * 24 * 60 * 60 * 1000);
            const amount = paid.filter((o) => dayKey(o.date) === date).reduce((sum, o) => sum + o.amount, 0);
            salesByDay.push({ date, amount });
        }

        const sold = {};
        for (const order of paid) {
            for (const item of order.items) {
                sold[item.name] = (sold[item.name] || 0) + item.quantity;
            }
        }
        const topFoods = Object.entries(sold)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([name, quantity]) => ({ name, quantity }));

        const recentOrders = [...paid]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5)
            .map((o) => ({
                id: String(o._id),
                customer: [o.address?.firstName, o.address?.lastName].filter(Boolean).join(" "),
                date: o.date,
                amount: o.amount,
                status: o.status
            }));

        res.json({
            success: true,
            data: { users, foods, orders: paid.length, totalSales, salesByDay, topFoods, recentOrders }
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Error fetching stats" });
    }
}

export { getDashboardStats };
