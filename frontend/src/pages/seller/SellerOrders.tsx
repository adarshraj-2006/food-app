
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";

import {
  ShoppingBag,
  Search,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  Utensils,
  IndianRupee,
  Phone,
  MapPin,
  CalendarDays,
  PackageCheck,
  AlertCircle,
  Filter,
  ChevronDown,
  Loader2
} from "lucide-react";

import { useStore } from "../../context/StoreContext";

// ---------------- TYPES ----------------

const STATUSES = [
  "Food Processing",
  "Out for Delivery",
  "Delivered",
  "Cancelled"
] as const;

type OrderStatus = typeof STATUSES[number];

interface OrderItem {
  _id?: string;
  name: string;
  quantity: number;
}

interface OrderAddress {
  firstName?: string;
  lastName?: string;
  street?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  phone?: string;
}

interface Order {
  id: string;
  amount: number;
  status: OrderStatus;
  items: OrderItem[];
  address: OrderAddress;
  paymentMethod: string;
  paid?: boolean;
  date: string | number;
}

type FilterStatus = "All" | OrderStatus;

// ---------------- STYLES ----------------

const card =
  "bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl";

const field =
  "border border-neutral-200 dark:border-neutral-700 rounded-xl px-3 py-2.5 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-white outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition";

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);

const formatDate = (date: string | number) => {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date unavailable";

  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

// ---------------- STATUS CONFIG ----------------

const statusConfig: Record<
  OrderStatus,
  {
    icon: typeof Clock;
    color: string;
    background: string;
  }
> = {
  "Food Processing": {
    icon: Clock,
    color: "text-amber-600",
    background: "bg-amber-500/10"
  },

  "Out for Delivery": {
    icon: Truck,
    color: "text-blue-500",
    background: "bg-blue-500/10"
  },

  Delivered: {
    icon: CheckCircle2,
    color: "text-green-500",
    background: "bg-green-500/10"
  },

  Cancelled: {
    icon: XCircle,
    color: "text-red-500",
    background: "bg-red-500/10"
  }
};

// ---------------- MAIN COMPONENT ----------------

const SellerOrders = () => {
  const { url, token } = useStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("All");
  const [search, setSearch] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [updatingIds, setUpdatingIds] = useState<string[]>([]);

  const requestRef = useRef(false);

  // ---------------- FETCH ORDERS ----------------

  const load = useCallback(async (manual = false) => {
    if (!token || requestRef.current) return;

    requestRef.current = true;

    if (manual) {
      setRefreshing(true);
    }

    try {
      const response = await axios.get(
        `${url}/api/seller/orders`,
        {
          headers: { token },
          timeout: 15000
        }
      );

      const data = response.data?.data;

      if (!Array.isArray(data)) {
        throw new Error("Invalid orders response");
      }

      setOrders(
        data.map((order: any) => ({
          ...order,
          id: String(order.id ?? order._id ?? ""),
          amount: Number(order.amount) || 0,
          items: Array.isArray(order.items) ? order.items : [],
          address: order.address || {},
          status: STATUSES.includes(order.status)
            ? order.status
            : "Food Processing"
        }))
      );

      setError("");

    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
          "Could not load orders. Please try again."
        );
      } else {
        setError("Unable to process order information.");
      }
    } finally {
      requestRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [url, token]);

  // ---------------- AUTO REFRESH ----------------

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError("Please login to view your orders.");
      return;
    }

    load();

    const timer = setInterval(() => {
      load();
    }, 20000);

    return () => clearInterval(timer);

  }, [load, token]);

  // ---------------- UPDATE ORDER STATUS ----------------

  const updateStatus = async (
    orderId: string,
    status: OrderStatus
  ) => {
    if (updatingIds.includes(orderId)) return;

    const previousOrder = orders.find(
      (order) => order.id === orderId
    );

    if (!previousOrder || previousOrder.status === status) return;

    setUpdatingIds((prev) => [...prev, orderId]);
    setError("");

    // Optimistic update
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? { ...order, status }
          : order
      )
    );

    try {
      await axios.post(
        `${url}/api/seller/orders/status`,
        {
          orderId,
          status
        },
        {
          headers: { token },
          timeout: 15000
        }
      );

    } catch (err: unknown) {

      // Roll back if the server rejects the update
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? previousOrder
            : order
        )
      );

      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
          "Order status was not saved."
        );
      } else {
        setError("Unable to update order status.");
      }

    } finally {
      setUpdatingIds((prev) =>
        prev.filter((id) => id !== orderId)
      );

      load();
    }
  };

  // ---------------- FILTER AND SEARCH ----------------

  const shown = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {

      const address = order.address || {};

      const fullName = [
        address.firstName,
        address.lastName
      ].filter(Boolean).join(" ");

      const searchable = [
        order.id,
        fullName,
        address.phone,
        address.city,
        ...order.items.map((item) => item.name)
      ].join(" ").toLowerCase();

      const matchesStatus =
        filter === "All" || order.status === filter;

      const matchesSearch =
        !query || searchable.includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, filter, search]);

  // ---------------- STATISTICS ----------------

  const stats = useMemo(() => ({
    total: orders.length,

    processing: orders.filter(
      (o) => o.status === "Food Processing"
    ).length,

    delivery: orders.filter(
      (o) => o.status === "Out for Delivery"
    ).length,

    delivered: orders.filter(
      (o) => o.status === "Delivered"
    ).length,

    cancelled: orders.filter(
      (o) => o.status === "Cancelled"
    ).length,

    revenue: orders
      .filter((o) => o.status === "Delivered")
      .reduce((sum, order) => sum + order.amount, 0)

  }), [orders]);

  // ---------------- FILTER BUTTONS ----------------

  const filters: {
    label: FilterStatus;
    count: number;
  }[] = [
    { label: "All", count: stats.total },
    { label: "Food Processing", count: stats.processing },
    { label: "Out for Delivery", count: stats.delivery },
    { label: "Delivered", count: stats.delivered },
    { label: "Cancelled", count: stats.cancelled }
  ];

  // ---------------- LOADING ----------------

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">

        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded" />

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className={`${card} h-28`} />
          ))}
        </div>

        <div className={`${card} h-32`} />

        <div className={`${card} h-48`} />

      </div>
    );
  }

  // ---------------- UI ----------------

  return (
    <div className="space-y-7 pb-10">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

        <div>

          <div className="flex items-center gap-2 text-orange-500 mb-2">
            <ShoppingBag size={17} />

            <span className="text-xs uppercase tracking-widest font-bold">
              Order Management
            </span>
          </div>

          <h2 className="text-2xl md:text-3xl font-black text-neutral-900 dark:text-white">
            Customer Orders
          </h2>

          <p className="text-sm text-neutral-500 mt-1">
            Track and manage your restaurant orders.
          </p>

        </div>

        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />

          Refresh Orders
        </button>

      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 text-red-500">

          <AlertCircle size={20} />

          <p className="text-sm flex-1">
            {error}
          </p>

          <button
            onClick={() => load(true)}
            className="text-sm font-bold underline"
          >
            Retry
          </button>

        </div>
      )}

      {/* STATISTICS */}

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">

        {[
          {
            label: "Total Orders",
            value: stats.total,
            icon: ShoppingBag,
            color: "text-orange-500",
            bg: "bg-orange-500/10"
          },
          {
            label: "Processing",
            value: stats.processing,
            icon: Clock,
            color: "text-amber-500",
            bg: "bg-amber-500/10"
          },
          {
            label: "Out for Delivery",
            value: stats.delivery,
            icon: Truck,
            color: "text-blue-500",
            bg: "bg-blue-500/10"
          },
          {
            label: "Delivered",
            value: stats.delivered,
            icon: CheckCircle2,
            color: "text-green-500",
            bg: "bg-green-500/10"
          }
        ].map((item) => (

          <div
            key={item.label}
            className={`${card} p-5 hover:shadow-md transition`}
          >

            <div className="flex items-center justify-between mb-4">

              <p className="text-sm text-neutral-500 font-medium">
                {item.label}
              </p>

              <div className={`p-2.5 rounded-xl ${item.bg} ${item.color}`}>
                <item.icon size={20} />
              </div>

            </div>

            <h3 className="text-3xl font-black text-neutral-900 dark:text-white">
              {item.value}
            </h3>

          </div>

        ))}

      </section>

      {/* REVENUE SUMMARY */}

      <div className={`${card} p-5 flex items-center justify-between gap-4`}>

        <div>

          <p className="text-sm text-neutral-500 font-medium">
            Delivered Order Revenue
          </p>

          <h3 className="text-2xl font-black text-neutral-900 dark:text-white mt-2">
            {currency(stats.revenue)}
          </h3>

          <p className="text-xs text-neutral-500 mt-1">
            Total amount from currently delivered orders
          </p>

        </div>

        <div className="w-12 h-12 rounded-xl bg-green-500/10 text-green-500 flex items-center justify-center">
          <IndianRupee size={24} />
        </div>

      </div>

      {/* FILTER AND SEARCH */}

      <section className={`${card} p-5`}>

        <div className="flex items-center gap-2 mb-4">

          <Filter size={18} className="text-orange-500" />

          <h3 className="font-bold text-neutral-900 dark:text-white">
            Filter Orders
          </h3>

        </div>

        <div className="flex flex-wrap gap-2 mb-5">

          {filters.map((item) => (

            <button
              key={item.label}
              onClick={() => setFilter(item.label)}
              className={`
                px-4 py-2.5 rounded-xl text-sm font-semibold
                border transition
                ${filter === item.label
                  ? "bg-orange-500 border-orange-500 text-white"
                  : "border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-orange-500"
                }
              `}
            >

              {item.label}

              <span className="ml-2 opacity-75">
                {item.count}
              </span>

            </button>

          ))}

        </div>

        <div className="relative">

          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, phone, food or order ID..."
            className={`${field} w-full pl-12`}
          />

        </div>

      </section>

      {/* ORDER LIST */}

      <section className="space-y-4">

        <div className="flex items-center justify-between">

          <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
            Orders
            <span className="text-sm font-medium text-neutral-500 ml-2">
              ({shown.length})
            </span>
          </h3>

          <span className="text-xs text-neutral-500">
            Auto-refresh: 20 seconds
          </span>

        </div>

        {shown.length === 0 && (

          <div className={`${card} p-12 text-center`}>

            <ShoppingBag
              size={40}
              className="mx-auto text-neutral-400"
            />

            <h3 className="font-bold text-lg text-neutral-900 dark:text-white mt-4">
              No orders found
            </h3>

            <p className="text-sm text-neutral-500 mt-2">
              {search
                ? "Try another search term."
                : "New customer orders will appear here."
              }
            </p>

            {(search || filter !== "All") && (
              <button
                onClick={() => {
                  setSearch("");
                  setFilter("All");
                }}
                className="mt-5 text-orange-500 font-bold text-sm"
              >
                Clear Filters
              </button>
            )}

          </div>

        )}

        {shown.map((order) => {

          const address = order.address || {};

          const status = statusConfig[order.status];
          const StatusIcon = status.icon;

          const customerName = [
            address.firstName,
            address.lastName
          ].filter(Boolean).join(" ") || "Customer";

          const isUpdating = updatingIds.includes(order.id);

          return (

            <article
              key={order.id}
              className={`${card} p-5 md:p-6 hover:shadow-md transition`}
            >

              {/* ORDER HEADER */}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-neutral-800">

                <div>

                  <div className="flex items-center gap-2 flex-wrap">

                    <h3 className="font-black text-neutral-900 dark:text-white">
                      Order #{order.id.slice(-6)}
                    </h3>

                    <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${status.color} ${status.background}`}>

                      <StatusIcon size={13} />

                      {order.status}

                    </span>

                  </div>

                  <p className="flex items-center gap-2 text-xs text-neutral-500 mt-2">

                    <CalendarDays size={14} />

                    {formatDate(order.date)}

                  </p>

                </div>

                <div className="sm:text-right">

                  <p className="text-xs text-neutral-500">
                    Order Amount
                  </p>

                  <h3 className="text-2xl font-black text-neutral-900 dark:text-white mt-1">
                    {currency(order.amount)}
                  </h3>

                </div>

              </div>

              {/* ORDER ITEMS */}

              <div className="py-5">

                <div className="flex items-center gap-2 mb-3">

                  <Utensils
                    size={17}
                    className="text-orange-500"
                  />

                  <h4 className="font-bold text-sm text-neutral-900 dark:text-white">
                    Ordered Items
                  </h4>

                </div>

                <div className="space-y-3">

                  {order.items.map((item, index) => (

                    <div
                      key={item._id || `${item.name}-${index}`}
                      className="flex items-center justify-between gap-3 text-sm"
                    >

                      <span className="text-neutral-700 dark:text-neutral-300">
                        {item.name}
                      </span>

                      <span className="font-bold text-neutral-900 dark:text-white whitespace-nowrap">
                        × {item.quantity}
                      </span>

                    </div>

                  ))}

                  {order.items.length === 0 && (
                    <p className="text-sm text-neutral-500">
                      No item details available.
                    </p>
                  )}

                </div>

              </div>

              {/* CUSTOMER INFORMATION */}

              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 space-y-3">

                <div className="flex items-center gap-2">

                  <div className="w-9 h-9 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                    {customerName.charAt(0).toUpperCase()}
                  </div>

                  <div>

                    <p className="font-bold text-sm text-neutral-900 dark:text-white">
                      {customerName}
                    </p>

                    <p className="text-xs text-neutral-500">
                      Customer
                    </p>

                  </div>

                </div>

                <div className="flex items-start gap-2 text-sm text-neutral-600 dark:text-neutral-300">

                  <MapPin
                    size={17}
                    className="text-orange-500 flex-shrink-0 mt-0.5"
                  />

                  <p>
                    {[
                      address.street,
                      address.city,
                      address.state,
                      address.zipcode
                    ].filter(Boolean).join(", ") || "Address unavailable"}
                  </p>

                </div>

                <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">

                  <Phone
                    size={16}
                    className="text-orange-500"
                  />

                  {address.phone || "Phone unavailable"}

                </div>

              </div>

              {/* PAYMENT AND STATUS */}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-5">

                <div>

                  <p className="text-xs text-neutral-500 mb-2">
                    Payment Method
                  </p>

                  <span className={`inline-flex items-center px-3 py-2 rounded-lg text-xs font-bold ${
                    order.paymentMethod?.toLowerCase() === "cod"
                      ? "bg-amber-500/10 text-amber-500"
                      : "bg-green-500/10 text-green-500"
                  }`}>

                    {order.paymentMethod?.toLowerCase() === "cod"
                      ? "Cash on Delivery"
                      : "Online Payment"}
                    {order.paid ? " · Received" : " · Pending"
                    }

                  </span>

                </div>

                <div className="w-full sm:w-auto">

                  <label className="block text-xs font-bold text-neutral-500 mb-2">
                    Update Order Status
                  </label>

                  <div className="relative">

                    <select
                      value={order.status}
                      disabled={isUpdating}
                      onChange={(e) =>
                        updateStatus(
                          order.id,
                          e.target.value as OrderStatus
                        )
                      }
                      className={`${field} w-full sm:min-w-52 appearance-none pr-10 font-semibold disabled:opacity-50`}
                    >

                      {STATUSES.map((status) => (

                        <option key={status} value={status}>
                          {status}
                        </option>

                      ))}

                    </select>

                    {isUpdating ? (
                      <Loader2
                        size={17}
                        className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-orange-500"
                      />
                    ) : (
                      <ChevronDown
                        size={17}
                        className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-400"
                      />
                    )}

                  </div>

                  {isUpdating && (
                    <p className="text-xs text-orange-500 mt-2">
                      Saving status...
                    </p>
                  )}

                </div>

              </div>

            </article>

          );

        })}

      </section>

    </div>
  );
};

export default SellerOrders;
