
import React, { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import axios from "axios";

import {
  LayoutDashboard,
  ShoppingBag,
  Utensils,
  LogOut,
  Menu,
  X,
  Store,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  CircleUserRound,
  Settings,
  Bell,
  AlertCircle
} from "lucide-react";

import Navbar from "../../components/layout/Navbar/Navbar";
import Footer from "../../components/layout/Footer/Footer";

import { useStore } from "../../context/StoreContext";
import { useAuth } from "../../components/context/AuthContext/AuthContext";

// ---------------- TYPES ----------------

interface Seller {
  restaurantName?: string;
  approved?: boolean;
  email?: string;
}

// ---------------- NAVIGATION ----------------

const menuItems = [
  {
    icon: LayoutDashboard,
    label: "Dashboard",
    path: "/seller",
    description: "Business overview"
  },
  {
    icon: ShoppingBag,
    label: "Orders",
    path: "/seller/orders",
    description: "Manage orders"
  },
  {
    icon: Utensils,
    label: "Menu Items",
    path: "/seller/menu",
    description: "Manage food products"
  }
];

// ---------------- COMPONENT ----------------

const SellerDashboard = () => {
  const location = useLocation();

  const { url, token } = useStore();
  const { logout } = useAuth();

  const [seller, setSeller] = useState<Seller | null>(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [showLogout, setShowLogout] = useState(false);

  // ---------------- LOAD SELLER ----------------

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setError("Please login to access your seller dashboard.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${url}/api/seller/me`,
        {
          headers: { token },
          timeout: 15000
        }
      );

      if (!response.data?.data) {
        throw new Error("Invalid seller information.");
      }

      setSeller(response.data.data);

    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
          "Could not connect to the server."
        );
      } else {
        setError("Unable to load restaurant information.");
      }
    } finally {
      setLoading(false);
    }
  }, [url, token]);

  useEffect(() => {
    load();
  }, [load]);

  // Close mobile sidebar after navigation

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // ---------------- ACTIVE ROUTE ----------------

  const isActive = (path: string) => {
    if (path === "/seller") {
      return location.pathname === "/seller";
    }

    return location.pathname.startsWith(path);
  };

  const currentPage =
    menuItems.find((item) => isActive(item.path));

  // ---------------- LOADING SCREEN ----------------

  if (loading && !seller) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-black flex flex-col">
        <Navbar />

        <div className="flex-1 pt-32 flex flex-col items-center justify-center">

          <div className="w-14 h-14 rounded-2xl bg-orange-500/10 flex items-center justify-center">
            <RefreshCw
              size={26}
              className="text-orange-500 animate-spin"
            />
          </div>

          <h2 className="mt-5 text-lg font-bold text-neutral-900 dark:text-white">
            Loading Seller Workspace
          </h2>

          <p className="text-sm text-neutral-500 mt-2">
            Preparing your restaurant dashboard...
          </p>

        </div>

        <Footer />
      </div>
    );
  }

  // ---------------- ERROR SCREEN ----------------

  if (error && !seller) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-black flex flex-col">
        <Navbar />

        <div className="flex-1 pt-32 px-4 flex justify-center items-center">

          <div className="max-w-md w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-8 text-center">

            <AlertCircle
              size={42}
              className="mx-auto text-red-500"
            />

            <h2 className="text-xl font-black text-neutral-900 dark:text-white mt-5">
              Workspace unavailable
            </h2>

            <p className="text-neutral-500 text-sm mt-2">
              {error}
            </p>

            <button
              onClick={load}
              className="mt-6 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold"
            >
              Try Again
            </button>

          </div>

        </div>

        <Footer />
      </div>
    );
  }

  // ---------------- APPROVAL SCREEN ----------------

  if (seller && !seller.approved) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-black flex flex-col">

        <Navbar />

        <main className="flex-1 pt-32 px-4 pb-10 flex items-center justify-center">

          <div className="max-w-lg w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-8 md:p-12 text-center shadow-sm">

            <div className="w-20 h-20 rounded-3xl bg-amber-500/10 flex items-center justify-center mx-auto">

              <ShieldAlert
                size={38}
                className="text-amber-500"
              />

            </div>

            <span className="inline-block mt-6 px-4 py-2 rounded-full bg-amber-500/10 text-amber-500 text-xs font-bold uppercase tracking-wider">
              Verification Pending
            </span>

            <h2 className="text-2xl font-black text-neutral-900 dark:text-white mt-4">
              Welcome, {seller.restaurantName || "Restaurant Partner"}!
            </h2>

            <p className="text-neutral-500 mt-3 leading-relaxed">
              Your restaurant registration is currently being reviewed by our administration team.
              Once approved, you can manage your menu and receive customer orders.
            </p>

            <div className="mt-7 p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 text-left">

              <div className="flex items-center gap-3">
                <ShieldCheck className="text-amber-500" />

                <div>
                  <p className="font-bold text-sm text-neutral-900 dark:text-white">
                    Account under review
                  </p>

                  <p className="text-xs text-neutral-500 mt-1">
                    Waiting for administrator approval.
                  </p>
                </div>

              </div>

            </div>

            <button
              onClick={load}
              disabled={loading}
              className="w-full mt-7 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />

              Check Approval Status
            </button>

            <button
              onClick={logout}
              className="mt-5 text-sm text-red-500 font-semibold"
            >
              Logout
            </button>

          </div>

        </main>

        <Footer />

      </div>
    );
  }

  // ---------------- MAIN DASHBOARD ----------------

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f8fa] dark:bg-[#09090b]">

      <Navbar />

      <div className="flex flex-1 pt-20">

        {/* MOBILE OVERLAY */}

        {mobileOpen && (
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
        )}

        {/* SIDEBAR */}

        <aside
          className={`
            fixed top-20 left-0 z-50
            h-[calc(100vh-80px)]
            bg-white dark:bg-[#111113]
            border-r border-neutral-200 dark:border-neutral-800
            transition-all duration-300
            ${collapsed ? "lg:w-20" : "lg:w-72"}
            w-72
            ${mobileOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
            }
          `}
        >

          <div className="h-full flex flex-col p-4">

            {/* RESTAURANT PROFILE */}

            <div className="flex items-center justify-between gap-2 mb-8">

              {!collapsed && (

                <div className="flex items-center gap-3 min-w-0">

                  <div className="w-11 h-11 flex-shrink-0 rounded-xl bg-orange-500 text-white flex items-center justify-center">
                    <Store size={23} />
                  </div>

                  <div className="min-w-0">

                    <h2 className="font-black text-neutral-900 dark:text-white truncate">
                      {seller?.restaurantName || "Seller Hub"}
                    </h2>

                    <p className="text-xs text-neutral-500">
                      Restaurant Partner
                    </p>

                  </div>

                </div>

              )}

              <button
                onClick={() => setCollapsed(!collapsed)}
                className="hidden lg:flex p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Toggle sidebar"
              >
                {collapsed
                  ? <PanelLeftOpen size={19} />
                  : <PanelLeftClose size={19} />
                }
              </button>

              <button
                onClick={() => setMobileOpen(false)}
                className="lg:hidden p-2"
              >
                <X size={20} />
              </button>

            </div>

            {/* NAVIGATION */}

            {!collapsed && (
              <p className="px-3 mb-3 text-[11px] uppercase tracking-widest font-bold text-neutral-400">
                Main Workspace
              </p>
            )}

            <nav className="space-y-2">

              {menuItems.map((item) => {

                const active = isActive(item.path);

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    title={collapsed ? item.label : ""}
                    className={`
                      flex items-center gap-3 px-3 py-3 rounded-xl
                      transition-all duration-200
                      ${active
                        ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                        : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      }
                    `}
                  >

                    <item.icon size={20} />

                    {!collapsed && (
                      <>
                        <span className="flex-1 text-sm font-semibold">
                          {item.label}
                        </span>

                        {active && <ChevronRight size={17} />}
                      </>
                    )}

                  </Link>
                );

              })}

            </nav>

            {/* RESTAURANT STATUS */}

            {!collapsed && (

              <div className="mt-8 p-4 rounded-2xl bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/50">

                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={18}
                    className="text-green-500"
                  />

                  <span className="text-sm font-bold text-neutral-900 dark:text-white">
                    Restaurant Verified
                  </span>

                </div>

                <p className="text-xs text-neutral-500 mt-2">
                  Your seller account is approved and active.
                </p>

              </div>

            )}

            <div className="flex-1" />

            {/* LOGOUT */}

            <button
              onClick={() => setShowLogout(true)}
              title={collapsed ? "Logout" : ""}
              className="flex items-center gap-3 px-3 py-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition"
            >

              <LogOut size={20} />

              {!collapsed && (
                <span className="font-semibold text-sm">
                  Logout
                </span>
              )}

            </button>

          </div>

        </aside>

        {/* MAIN CONTENT */}

        <main className="flex-1 min-w-0">

          <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-7">

            {/* PAGE HEADER */}

            <div className="flex items-center justify-between gap-4 mb-8">

              <div className="flex items-center gap-3">

                <button
                  onClick={() => setMobileOpen(true)}
                  className="lg:hidden p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"
                >
                  <Menu size={20} />
                </button>

                <div>

                  <p className="text-xs text-neutral-500 font-medium mb-1">
                    Seller Workspace / {currentPage?.label || "Dashboard"}
                  </p>

                  <h1 className="text-2xl md:text-3xl font-black text-neutral-900 dark:text-white">
                    {currentPage?.label || "Seller Dashboard"}
                  </h1>

                </div>

              </div>

              <div className="flex items-center gap-2">

                <button
                  onClick={load}
                  disabled={loading}
                  title="Refresh seller data"
                  className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:text-orange-500"
                >
                  <RefreshCw
                    size={19}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>

                <div className="hidden sm:flex items-center gap-3 p-2 pr-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">

                  <div className="w-9 h-9 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center">
                    <CircleUserRound size={22} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-neutral-900 dark:text-white">
                      {seller?.restaurantName || "Seller"}
                    </p>

                    <p className="text-xs text-green-500">
                      Active Account
                    </p>
                  </div>

                </div>

              </div>

            </div>

            {/* PAGE CONTENT */}

            <div className="min-w-0">

              <Outlet />

            </div>

          </div>

        </main>

      </div>

      <Footer />

      {/* LOGOUT CONFIRMATION */}

      {showLogout && (

        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4">

          <div className="max-w-sm w-full p-7 rounded-3xl bg-white dark:bg-neutral-900 shadow-2xl">

            <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
              <LogOut size={25} />
            </div>

            <h3 className="text-xl font-black text-neutral-900 dark:text-white mt-5">
              Logout from dashboard?
            </h3>

            <p className="text-sm text-neutral-500 mt-2">
              Are you sure you want to end your seller session?
            </p>

            <div className="flex gap-3 mt-7">

              <button
                onClick={() => setShowLogout(false)}
                className="flex-1 py-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-white font-bold"
              >
                Cancel
              </button>

              <button
                onClick={logout}
                className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold"
              >
                Logout
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
};

export default SellerDashboard;
