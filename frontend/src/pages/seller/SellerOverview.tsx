import React, { useEffect, useState } from "react";
import axios from "axios";
import { useStore } from "../../context/StoreContext";

const SellerOverview = () => {
  const { url, token } = useStore();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    axios.get(`${url}/api/seller/stats`, { headers: { token } })
      .then((response) => setStats(response.data.data))
      .catch((error) => console.error("Error loading stats:", error));
  }, [token]);

  if (!stats) return <p className="text-neutral-500">Loading...</p>;

  const cards = [
    ["Today's Sales", `₹${stats.todaySales}`],
    ["Total Sales", `₹${stats.totalSales}`],
    ["Active Orders", stats.activeOrders],
    ["Menu Items", stats.menuItems],
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map(([label, value]) => (
          <div key={label} className="bg-white dark:bg-neutral-900 p-5 rounded-2xl shadow-sm">
            <p className="text-sm text-neutral-500">{label}</p>
            <p className="text-2xl font-black text-neutral-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>
      <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl shadow-sm">
        <h3 className="font-bold text-neutral-900 dark:text-white mb-3">Top selling dishes</h3>
        {stats.topFoods.length === 0 && <p className="text-neutral-500">No sales yet</p>}
        {stats.topFoods.map((food) => (
          <div key={food.name} className="flex justify-between py-2 text-neutral-700 dark:text-neutral-300">
            <span>{food.name}</span>
            <span className="font-bold">{food.quantity} sold</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SellerOverview;
