import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import axios from 'axios';
import { LayoutDashboard, ShoppingBag, Utensils, LogOut } from 'lucide-react';
import Navbar from '../../components/layout/Navbar/Navbar';
import Footer from '../../components/layout/Footer/Footer';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../components/context/AuthContext/AuthContext';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/seller' },
  { icon: ShoppingBag, label: 'Orders', path: '/seller/orders' },
  { icon: Utensils, label: 'Menu Items', path: '/seller/menu' },
];

const SellerDashboard = () => {
  const location = useLocation();
  const { url, token } = useStore();
  const { logout } = useAuth();
  const [seller, setSeller] = useState(null);
  const [error, setError] = useState("");

  const load = () => {
    setError("");
    axios.get(`${url}/api/seller/me`, { headers: { token } })
      .then((response) => setSeller(response.data.data))
      .catch((err) => setError(err.response?.data?.message || "Could not reach the server"));
  };

  useEffect(() => {
    if (token) load();
  }, [token]);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-black flex flex-col">
      <Navbar />
      <div className="pt-24 flex-grow px-4 lg:px-8 max-w-7xl mx-auto w-full flex flex-col lg:flex-row gap-8 pb-10">
        <aside className="lg:w-64 flex-shrink-0">
          <h2 className="text-xl font-black text-neutral-900 dark:text-white mb-4">{seller?.restaurantName || "Seller Hub"}</h2>
          <nav className="flex lg:flex-col gap-2 flex-wrap">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium ${location.pathname === item.path ? "bg-orange-500 text-white" : "text-neutral-600 dark:text-neutral-400"}`}
              >
                <item.icon size={18} /> {item.label}
              </Link>
            ))}
            <button onClick={logout} className="flex items-center gap-2 px-4 py-3 rounded-xl font-medium text-red-500">
              <LogOut size={18} /> Logout
            </button>
          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          {error && <p className="text-red-500 font-medium">{error} <button onClick={load} className="underline">Try again</button></p>}
          {seller && !seller.approved && (
            <div className="bg-white dark:bg-neutral-900 rounded-3xl p-8 text-center">
              <h3 className="text-xl font-bold text-neutral-900 dark:text-white mb-2">Waiting for approval</h3>
              <p className="text-neutral-500 mb-4">The admin must approve your restaurant before you can add dishes.</p>
              <button onClick={load} className="px-6 py-2 rounded-xl bg-orange-500 text-white font-bold">Check again</button>
            </div>
          )}
          {seller?.approved && <Outlet />}
          {!seller && !error && <p className="text-neutral-500">Loading your restaurant…</p>}
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default SellerDashboard;
