
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import {
  IndianRupee,
  TrendingUp,
  ShoppingBag,
  Utensils,
  RefreshCw,
  Trophy,
  CalendarDays,
  ArrowUpRight,
  AlertCircle,
  Clock3,
  BarChart3,
  Plus,
  Wallet
} from "lucide-react";

import { useStore } from "../../context/StoreContext";

// ---------------- TYPES ----------------

interface WeekData {
  date: string;
  amount: number;
}

interface FoodData {
  name: string;
  quantity: number;
}

interface SellerStats {
  todaySales: number;
  totalSales: number;
  activeOrders: number;
  menuItems: number;
  week: WeekData[];
  topFoods: FoodData[];
}

// ---------------- HELPERS ----------------

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);

const number = (value: number) =>
  new Intl.NumberFormat("en-IN").format(value);

const formatDate = (date: string) => {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short"
  });
};

// ---------------- CARD STYLE ----------------

const card =
  "bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl";

const Skeleton = () => (
  <div className={`${card} p-5 animate-pulse`}>
    <div className="h-4 w-24 bg-neutral-200 dark:bg-neutral-800 rounded mb-5" />
    <div className="h-8 w-32 bg-neutral-200 dark:bg-neutral-800 rounded" />
  </div>
);

// ---------------- MAIN COMPONENT ----------------

const SellerOverview = () => {
  const { url, token } = useStore();

  const [stats, setStats] = useState<SellerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef(false);

  // ---------------- FETCH STATS ----------------

  const loadStats = useCallback(async (manual = false) => {
    if (!token || requestRef.current) return;

    requestRef.current = true;

    if (manual) {
      setRefreshing(true);
    } else if (!stats) {
      setLoading(true);
    }

    try {
      const response = await axios.get(
        `${url}/api/seller/stats`,
        {
          headers: { token },
          timeout: 15000
        }
      );

      const data = response.data?.data;

      if (!data) {
        throw new Error("Invalid dashboard response");
      }

      setStats({
        todaySales: Number(data.todaySales) || 0,
        totalSales: Number(data.totalSales) || 0,
        activeOrders: Number(data.activeOrders) || 0,
        menuItems: Number(data.menuItems) || 0,

        week: Array.isArray(data.week)
          ? data.week.map((item: any) => ({
              date: String(item.date || ""),
              amount: Math.max(0, Number(item.amount) || 0)
            }))
          : [],

        topFoods: Array.isArray(data.topFoods)
          ? data.topFoods.map((item: any) => ({
              name: String(item.name || "Unnamed dish"),
              quantity: Math.max(0, Number(item.quantity) || 0)
            }))
          : []
      });

      setError("");

    } catch (err: unknown) {

      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
          "Unable to load sales data. Please try again."
        );
      } else {
        setError("Something went wrong while loading dashboard.");
      }

    } finally {
      requestRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [url, token, stats]);

  // ---------------- AUTO REFRESH ----------------

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    loadStats();

    const timer = setInterval(() => {
      loadStats();
    }, 30000);

    return () => clearInterval(timer);

  }, [token, loadStats]);

  // ---------------- CHART DATA ----------------

  const week = stats?.week || [];

  const maxSales = Math.max(
    1,
    ...week.map((item) => item.amount)
  );

  const totalWeeklySales = week.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const topFoods = stats?.topFoods || [];

  const maxQuantity = Math.max(
    1,
    ...topFoods.map((food) => food.quantity)
  );

  // ---------------- LOADING ----------------

  if (loading && !stats) {
    return (
      <div className="space-y-6">

        <div className="animate-pulse space-y-2">
          <div className="h-7 w-48 rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-4 w-64 rounded bg-neutral-200 dark:bg-neutral-800" />
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} />
          ))}
        </div>

        <Skeleton />
        <Skeleton />

      </div>
    );
  }

  // ---------------- ERROR SCREEN ----------------

  if (!stats && error) {
    return (
      <div className={`${card} p-10 text-center`}>

        <AlertCircle
          size={40}
          className="mx-auto text-red-500 mb-4"
        />

        <h2 className="text-xl font-bold dark:text-white">
          Dashboard unavailable
        </h2>

        <p className="text-neutral-500 mt-2">
          {error}
        </p>

        <button
          onClick={() => loadStats(true)}
          className="mt-5 px-6 py-3 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600"
        >
          Try Again
        </button>

      </div>
    );
  }

  if (!stats) return null;

  // ---------------- STAT CARDS ----------------

  const cards = [
    {
      label: "Today's Revenue",
      value: currency(stats.todaySales),
      icon: IndianRupee,
      color: "text-green-500",
      bg: "bg-green-500/10",
      description: "Revenue generated today"
    },
    {
      label: "Total Revenue",
      value: currency(stats.totalSales),
      icon: Wallet,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      description: "Overall restaurant revenue"
    },
    {
      label: "Active Orders",
      value: number(stats.activeOrders),
      icon: ShoppingBag,
      color: "text-orange-500",
      bg: "bg-orange-500/10",
      description: "Orders currently active"
    },
    {
      label: "Menu Items",
      value: number(stats.menuItems),
      icon: Utensils,
      color: "text-purple-500",
      bg: "bg-purple-500/10",
      description: "Available menu products"
    }
  ];

  // ---------------- UI ----------------

  return (
    <div className="space-y-7 pb-10">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

        <div>
          <div className="flex items-center gap-2 text-orange-500 mb-2">
            <BarChart3 size={17} />
            <span className="text-xs font-bold uppercase tracking-widest">
              Business Analytics
            </span>
          </div>

          <h2 className="text-2xl md:text-3xl font-black text-neutral-900 dark:text-white">
            Dashboard Overview
          </h2>

          <p className="text-sm text-neutral-500 mt-1">
            Monitor your restaurant's performance.
          </p>
        </div>

        <button
          onClick={() => loadStats(true)}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold transition"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>

      </div>

      {/* ERROR BANNER */}

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 text-red-500">
          <AlertCircle size={19} />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* STATISTICS */}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        {cards.map((item) => (
          <div
            key={item.label}
            className={`${card} p-5 hover:shadow-lg hover:-translate-y-1 transition-all duration-300`}
          >

            <div className="flex items-center justify-between mb-5">

              <p className="text-sm font-semibold text-neutral-500">
                {item.label}
              </p>

              <div className={`p-3 rounded-xl ${item.bg} ${item.color}`}>
                <item.icon size={21} />
              </div>

            </div>

            <h3 className="text-2xl md:text-3xl font-black text-neutral-900 dark:text-white break-words">
              {item.value}
            </h3>

            <p className="text-xs text-neutral-500 mt-2">
              {item.description}
            </p>

          </div>
        ))}

      </section>

      {/* WEEKLY SALES CHART */}

      <section className={`${card} p-5 md:p-7`}>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">

          <div>
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
              Revenue Analytics
            </h3>

            <p className="text-sm text-neutral-500 mt-1">
              Sales performance over the last 7 days
            </p>
          </div>

          <div className="px-4 py-3 rounded-xl bg-orange-50 dark:bg-orange-950/20">
            <p className="text-xs text-neutral-500">
              Weekly Revenue
            </p>

            <p className="text-xl font-black text-orange-500">
              {currency(totalWeeklySales)}
            </p>
          </div>

        </div>

        {week.length > 0 ? (

          <div className="h-64 flex items-end gap-2 sm:gap-5 border-b border-neutral-200 dark:border-neutral-800 pb-2">

            {week.map((item, index) => {

              const percentage = item.amount > 0
                ? Math.max((item.amount / maxSales) * 100, 4)
                : 0;

              return (
                <div
                  key={`${item.date}-${index}`}
                  className="flex-1 h-full flex flex-col justify-end items-center gap-2 min-w-0"
                >

                  <span className="text-[10px] sm:text-xs font-semibold text-neutral-600 dark:text-neutral-300 truncate max-w-full">
                    {currency(item.amount)}
                  </span>

                  <div className="w-full max-w-14 h-full flex items-end">

                    <div
                      title={`${formatDate(item.date)}: ${currency(item.amount)}`}
                      style={{
                        height: `${percentage}%`
                      }}
                      className={`
                        w-full rounded-t-lg transition-all duration-500
                        ${item.amount === 0
                          ? "bg-neutral-200 dark:bg-neutral-800"
                          : "bg-orange-500 hover:bg-orange-600"
                        }
                      `}
                    />

                  </div>

                  <span className="text-[10px] sm:text-xs text-neutral-500 whitespace-nowrap">
                    {formatDate(item.date)}
                  </span>

                </div>
              );
            })}

          </div>

        ) : (

          <div className="h-56 flex flex-col items-center justify-center text-neutral-400">
            <BarChart3 size={35} />
            <p className="mt-3 text-sm">
              No weekly sales data available.
            </p>
          </div>

        )}

        <div className="flex items-center gap-2 mt-5 text-xs text-neutral-500">
          <span className="w-3 h-3 bg-orange-500 rounded-sm" />
          Revenue generated per day
        </div>

      </section>

      {/* TOP SELLING FOODS */}

      <section className={`${card} p-5 md:p-7`}>

        <div className="flex items-center justify-between mb-6">

          <div>
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
              Best Selling Dishes
            </h3>

            <p className="text-sm text-neutral-500 mt-1">
              Your most popular menu items
            </p>
          </div>

          <div className="p-3 rounded-xl bg-yellow-500/10 text-yellow-500">
            <Trophy size={22} />
          </div>

        </div>

        {topFoods.length > 0 ? (

          <div className="space-y-6">

            {topFoods
              .slice()
              .sort((a, b) => b.quantity - a.quantity)
              .map((food, index) => (

                <div key={`${food.name}-${index}`}>

                  <div className="flex justify-between items-center gap-3 mb-2">

                    <div className="flex items-center gap-3 min-w-0">

                      <span className="w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-950/30 text-orange-500 font-bold text-sm">
                        #{index + 1}
                      </span>

                      <span className="font-semibold text-sm text-neutral-800 dark:text-white truncate">
                        {food.name}
                      </span>

                    </div>

                    <span className="text-sm font-bold text-neutral-500 whitespace-nowrap">
                      {number(food.quantity)} sold
                    </span>

                  </div>

                  <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">

                    <div
                      className="h-full bg-orange-500 rounded-full transition-all duration-700"
                      style={{
                        width: `${(food.quantity / maxQuantity) * 100}%`
                      }}
                    />

                  </div>

                </div>

              ))}

          </div>

        ) : (

          <div className="text-center py-10">

            <Utensils
              size={35}
              className="mx-auto text-neutral-400"
            />

            <p className="font-semibold text-neutral-700 dark:text-white mt-3">
              No dishes sold yet
            </p>

            <p className="text-sm text-neutral-500 mt-1">
              Add dishes and start receiving orders.
            </p>

            <Link
              to="/seller/menu"
              className="inline-flex items-center gap-2 mt-5 px-5 py-3 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600"
            >
              <Plus size={17} />
              Add Menu Items
            </Link>

          </div>

        )}

      </section>

      {/* QUICK ACTIONS */}

      <section className={`${card} p-5 md:p-7`}>

        <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-5">
          Quick Actions
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          <Link
            to="/seller/orders"
            className="flex items-center justify-between gap-3 p-5 rounded-xl bg-neutral-50 dark:bg-neutral-800 hover:bg-orange-50 dark:hover:bg-orange-950/20 transition"
          >

            <div className="flex items-center gap-3">
              <ShoppingBag className="text-orange-500" />

              <div>
                <p className="font-bold text-neutral-900 dark:text-white">
                  Manage Orders
                </p>

                <p className="text-xs text-neutral-500 mt-1">
                  View and process orders
                </p>
              </div>
            </div>

            <ArrowUpRight size={19} className="text-neutral-400" />

          </Link>

          <Link
            to="/seller/menu"
            className="flex items-center justify-between gap-3 p-5 rounded-xl bg-neutral-50 dark:bg-neutral-800 hover:bg-orange-50 dark:hover:bg-orange-950/20 transition"
          >

            <div className="flex items-center gap-3">
              <Utensils className="text-orange-500" />

              <div>
                <p className="font-bold text-neutral-900 dark:text-white">
                  Manage Menu
                </p>

                <p className="text-xs text-neutral-500 mt-1">
                  Add or update food items
                </p>
              </div>
            </div>

            <ArrowUpRight size={19} className="text-neutral-400" />

          </Link>

        </div>

      </section>

      {/* FOOTER STATUS */}

      <div className="flex items-center justify-between flex-wrap gap-3 text-xs text-neutral-500 px-1">

        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full" />
          Dashboard connected
        </div>

        <div className="flex items-center gap-2">
          <Clock3 size={14} />
          Auto-refresh every 30 seconds
        </div>

      </div>

    </div>
  );
};

export default SellerOverview;
