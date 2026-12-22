import React, { useEffect, useState } from "react";
import axios from "axios";
import { useStore } from "../../context/StoreContext";

const STATUSES = ["Food Processing", "Out for Delivery", "Delivered", "Cancelled"];

const SellerOrders = () => {
  const { url, token } = useStore();
  const [orders, setOrders] = useState([]);

  const load = () =>
    axios.get(`${url}/api/seller/orders`, { headers: { token } })
      .then((response) => setOrders(response.data.data || []))
      .catch((error) => console.error("Error loading orders:", error));

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [token]);

  const changeStatus = async (orderId, status) => {
    try {
      await axios.post(`${url}/api/seller/orders/status`, { orderId, status }, { headers: { token } });
      load();
    } catch (error) {
      alert(error.response?.data?.message || "Could not update the order");
    }
  };

  if (orders.length === 0) return <p className="text-neutral-500">No orders yet</p>;

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <div key={order.id} className="bg-white dark:bg-neutral-900 rounded-2xl p-5 shadow-sm text-neutral-700 dark:text-neutral-300">
          <div className="flex flex-wrap justify-between gap-3 mb-3">
            <p className="font-bold">#{order.id.slice(-6)} · {new Date(order.date).toLocaleString("en-IN")}</p>
            <select value={order.status} onChange={(e) => changeStatus(order.id, e.target.value)} className="rounded-lg border border-neutral-300 p-2 bg-transparent">
              {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
          {order.items.map((item) => (
            <p key={item._id}>{item.quantity} × {item.name}</p>
          ))}
          <p className="font-bold mt-2">₹{order.amount}</p>
          <p className="text-sm text-neutral-500 mt-2">
            {order.address.firstName} {order.address.lastName}, {order.address.street}, {order.address.city} {order.address.zipcode} · {order.address.phone}
          </p>
        </div>
      ))}
    </div>
  );
};

export default SellerOrders;
