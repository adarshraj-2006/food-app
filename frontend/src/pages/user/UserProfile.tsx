import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Package, MapPin } from "lucide-react";
import { useAuth } from "../../components/context/AuthContext/AuthContext";
import { useStore } from "../../context/StoreContext";

const UserProfile = () => {
  const { user } = useAuth();
  const { url, token } = useStore();
  const [counts, setCounts] = useState({ orders: "-", addresses: "-" });

  useEffect(() => {
    if (!token) return;
    const config = { headers: { token } };
    Promise.all([
      axios.post(`${url}/api/order/userorders`, {}, config),
      axios.get(`${url}/api/user/addresses`, config),
    ])
      .then(([orders, addresses]) => setCounts({
        orders: String((orders.data.data || []).length),
        addresses: String((addresses.data.data || []).length),
      }))
      .catch((error) => console.error("Error loading profile:", error));
  }, [token]);

  const stats = [
    { icon: Package, label: "Total Orders", value: counts.orders, path: "/user/orders" },
    { icon: MapPin, label: "Saved Addresses", value: counts.addresses, path: "/user/addresses" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-6">
        <img src={user?.avatar} alt={user?.name} className="w-24 h-24 rounded-3xl" />
        <div className="min-w-0">
          <h1 className="text-3xl font-black text-neutral-900 truncate">{user?.name}</h1>
          <p className="text-neutral-500 font-medium truncate">{user?.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {stats.map((stat) => (
          <Link key={stat.label} to={stat.path} className="rounded-3xl p-6 border border-neutral-100 shadow-sm hover:shadow-md">
            <stat.icon size={24} className="text-orange-500 mb-4" />
            <p className="text-3xl font-black text-neutral-900">{stat.value}</p>
            <p className="text-sm font-medium text-neutral-500">{stat.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default UserProfile;
