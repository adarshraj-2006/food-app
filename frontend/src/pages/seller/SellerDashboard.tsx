import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import axios from "axios";
import { LayoutDashboard, ShoppingBag, Utensils, Store, BarChart3, Wallet, Star, Bell, Settings, LogOut, Menu, PanelLeft } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useAuth } from "../../components/context/AuthContext/AuthContext";

const GROUPS = [
  ["Daily work", [["", "Overview", LayoutDashboard], ["orders", "Orders", ShoppingBag], ["menu", "Menu management", Utensils], ["notifications", "Notifications", Bell]]],
  ["Business", [["analytics", "Analytics", BarChart3], ["earnings", "Earnings", Wallet], ["reviews", "Reviews", Star]]],
  ["More", [["profile", "Restaurant profile", Store], ["settings", "Settings", Settings]]],
] as const;

const SellerDashboard = () => {
  const { url, token } = useStore();
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const [seller, setSeller] = useState<any>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(() => Number(localStorage.getItem("sellerSidebar")) || 256);
  const mini = width < 140;

  const load = () => axios.get(`${url}/api/seller/me`, { headers: { token } })
    .then((r) => { setSeller(r.data.data); setError(""); })
    .catch((e) => setError(e.response?.data?.message || "Could not reach the server"));

  useEffect(() => { if (token) load(); }, [token]);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => localStorage.setItem("sellerSidebar", String(width)), [width]);

  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 1) setWidth(e.clientX < 140 ? 76 : Math.min(360, Math.max(200, e.clientX)));
  };

  return (
    <div className="h-screen flex bg-neutral-50 dark:bg-black dark:text-white">
      {open && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setOpen(false)} />}
      <aside style={{ width }} className={`fixed lg:static inset-y-0 left-0 z-40 shrink-0 flex bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 ${open ? "" : "-translate-x-full"} lg:translate-x-0 transition-transform`}>
        <nav className="flex-1 min-w-0 overflow-y-auto p-3">
          <p className="font-black text-lg px-3 py-2 truncate">{mini ? "T." : seller?.restaurantName || "Seller Hub"}</p>
          {GROUPS.map(([title, items]) => (
            <div key={title} className="mt-3 border-t border-neutral-100 dark:border-neutral-800 pt-3">
              {!mini && <p className="px-3 mb-1 text-sm text-neutral-400">{title}</p>}
              {items.map(([path, label, Icon]) => (
                <NavLink key={path} end to={path ? `/seller/${path}` : "/seller"} title={label}
                  className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium ${isActive ? "bg-orange-500 text-white" : "hover:bg-orange-50 dark:hover:bg-neutral-800"}`}>
                  <Icon size={20} className="shrink-0" />{!mini && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
          <button onClick={logout} title="Log out" className="mt-4 flex items-center gap-3 px-3 py-2.5 text-red-500"><LogOut size={20} />{!mini && "Log out"}</button>
        </nav>
        <div onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag}
          className="hidden lg:block w-1.5 cursor-col-resize touch-none hover:bg-orange-400" title="Drag to resize" />
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center gap-3 p-3 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <button aria-label="Open menu" className="lg:hidden" onClick={() => { setWidth(Math.max(width, 256)); setOpen(true); }}><Menu /></button>
          <button aria-label="Collapse sidebar" className="hidden lg:block" onClick={() => setWidth(mini ? 256 : 76)}><PanelLeft /></button>
          <p className="font-bold">Tomato seller dashboard</p>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {error && <p className="text-red-500">{error} <button onClick={load} className="underline">Try again</button></p>}
          {seller && !seller.approved && <p>Waiting for admin approval. <button onClick={load} className="underline">Check again</button></p>}
          {seller?.approved ? <Outlet /> : !seller && !error && <p>Loading your restaurant…</p>}
        </main>
      </div>
    </div>
  );
};

export default SellerDashboard;
