import { useEffect, useState } from "react";
import axios from "axios";
import { useStore } from "../../context/StoreContext";

const STATUSES = ["Food Processing", "Out for Delivery", "Delivered", "Cancelled"];
const field = "border rounded-xl px-3 py-2 bg-transparent";

const SellerOrders = () => {
  const { url, token } = useStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const config = { headers: { token } };

  const load = () => axios.get(`${url}/api/seller/orders`, config)
    .then((r) => { setOrders(r.data.data || []); setError(""); })
    .catch((e) => setError(e.response?.data?.message || "Could not load orders"));

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [url, token]);

  const update = (orderId: string, status: string) =>
    axios.post(`${url}/api/seller/orders/status`, { orderId, status }, config).then(load)
      .catch((e) => setError(e.response?.data?.message || "Status was not saved"));

  const shown = orders.filter((o) => (filter === "All" || o.status === filter) &&
    `${o.id} ${o.address.firstName} ${o.address.phone}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4 dark:text-white">
      <div className="flex flex-wrap gap-2">
        {["All", ...STATUSES].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`${field} ${filter === s ? "!bg-orange-500 text-white" : ""}`}>
            {s} ({s === "All" ? orders.length : orders.filter((o) => o.status === s).length})
          </button>
        ))}
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or order ID" className={`${field} flex-1 min-w-48`} />
      </div>
      {error && <p className="text-red-500">{error}</p>}
      {!shown.length && <p>No orders to show.</p>}
      {shown.map((o) => (
        <div key={o.id} className="bg-white dark:bg-neutral-900 rounded-2xl p-5">
          <p className="font-bold flex justify-between"><span>Order #{o.id.slice(-6)}</span><span>₹{o.amount}</span></p>
          {o.items.map((i: any) => <p key={i._id}>{i.name} × {i.quantity}</p>)}
          <p className="text-neutral-500">{o.address.firstName} {o.address.lastName}, {o.address.street}, {o.address.city}. {o.address.phone}</p>
          <p className="text-neutral-500 mb-2">{o.paymentMethod === "cod" ? "Cash on delivery" : "Paid online"}, {new Date(o.date).toLocaleString()}</p>
          <select value={o.status} onChange={(e) => update(o.id, e.target.value)} className={field}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
};

export default SellerOrders;
