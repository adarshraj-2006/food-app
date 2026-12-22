import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useStore } from "../../context/StoreContext";

const card = "bg-white dark:bg-neutral-900 dark:text-white rounded-2xl p-5";

const SellerOverview = () => {
  const { url, token } = useStore();
  const [stats, setStats] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = () => axios.get(`${url}/api/seller/stats`, { headers: { token } })
      .then((r) => { setStats(r.data.data); setError(""); })
      .catch(() => setError("Could not load your sales. Retrying in 30 seconds."));
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [url, token]);

  if (!stats) return <p className="text-neutral-500">{error || "Loading…"}</p>;
  const max = Math.max(1, ...stats.week.map((d: any) => d.amount));

  return (
    <div className="space-y-4">
      {error && <p className="text-red-500">{error}</p>}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[["Today's sales", `₹${stats.todaySales}`], ["Total sales", `₹${stats.totalSales}`], ["Active orders", stats.activeOrders], ["Menu items", stats.menuItems]].map(([label, value]) => (
          <div key={label} className={card}><p className="text-neutral-500">{label}</p><p className="text-3xl font-black">{value}</p></div>
        ))}
      </div>
      <div className={card}>
        <h3 className="font-bold mb-3">Sales in the last 7 days</h3>
        <div className="flex items-end gap-2 h-44">
          {stats.week.map((d: any) => (
            <div key={d.date} className="flex-1 h-full flex flex-col justify-end items-center text-xs">
              <span>₹{d.amount}</span>
              <div className="w-full bg-orange-500 rounded-t" style={{ height: `${(d.amount / max) * 75}%` }} />
              <span>{d.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className={card}>
        <h3 className="font-bold mb-2">Top selling dishes</h3>
        {stats.topFoods.map((f: any) => <p key={f.name} className="flex justify-between py-1"><span>{f.name}</span><span>{f.quantity} sold</span></p>)}
        {!stats.topFoods.length && <p>No sales yet. <Link to="/seller/menu" className="text-orange-500">Add dishes to your menu</Link></p>}
      </div>
    </div>
  );
};

export default SellerOverview;
