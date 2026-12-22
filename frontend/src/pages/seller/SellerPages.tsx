import { useEffect, useState } from "react";
import axios from "axios";
import { useStore } from "../../context/StoreContext";

const card = "bg-white dark:bg-neutral-900 rounded-2xl p-5";
const field = "w-full border rounded-xl px-3 py-2 bg-transparent";

function useSellerData(path: string) {
  const { url, token } = useStore();
  const [data, setData] = useState<any>(null);
  const [message, setMessage] = useState("");
  const config = { headers: { token } };
  useEffect(() => {
    axios.get(`${url}/api/seller/${path}`, config).then((r) => setData(r.data.data))
      .catch((e) => setMessage(e.response?.data?.message || "Could not load. Refresh to try again."));
  }, [url, token, path]);
  const save = (body: object) => axios.post(`${url}/api/seller/profile`, body, config)
    .then(() => setMessage("Saved")).catch((e) => setMessage(e.response?.data?.message || "Not saved"));
  return { data, setData, message, save };
}

const Stats = ({ items }: { items: [string, string | number][] }) => (
  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
    {items.map(([label, value]) => <div key={label} className={card}><p className="text-neutral-500">{label}</p><p className="text-3xl font-black">{value}</p></div>)}
  </div>
);

const money = (list: any[]) => `₹${list.reduce((t, o) => t + o.amount, 0).toFixed(2)}`;
const live = (list: any[]) => list.filter((o) => o.status !== "Cancelled");
const isPaid = (o: any) => o.paymentMethod !== "cod" || o.status === "Delivered";

export function Analytics() {
  const { data, message } = useSellerData("orders");
  if (!data) return <p>{message || "Loading…"}</p>;
  const ok = live(data);
  return <Stats items={[["Orders received", data.length], ["Average order value", `₹${ok.length ? (ok.reduce((t: number, o: any) => t + o.amount, 0) / ok.length).toFixed(2) : 0}`], ["Delivered", data.filter((o: any) => o.status === "Delivered").length], ["Cancelled", data.length - ok.length], ["Cash on delivery", data.filter((o: any) => o.paymentMethod === "cod").length], ["Online", data.filter((o: any) => o.paymentMethod !== "cod").length]]} />;
}

export function Earnings() {
  const { data, message } = useSellerData("orders");
  if (!data) return <p>{message || "Loading…"}</p>;
  const ok = live(data), paid = ok.filter(isPaid);
  return <Stats items={[["Collected", money(paid)], ["Paid online", money(paid.filter((o) => o.paymentMethod !== "cod"))], ["Cash collected", money(paid.filter((o) => o.paymentMethod === "cod"))], ["Cash still to collect", money(ok.filter((o) => !isPaid(o)))]]} />;
}

export function Notifications() {
  const { data, message } = useSellerData("orders");
  if (!data) return <p>{message || "Loading…"}</p>;
  const fresh = data.filter((o: any) => o.status === "Food Processing");
  return (
    <div className="space-y-3">
      {!fresh.length && <p>No new orders waiting.</p>}
      {fresh.map((o: any) => <div key={o.id} className={card}>Order #{o.id.slice(-6)} for ₹{o.amount} is waiting to be prepared.</div>)}
    </div>
  );
}

export function Reviews() {
  return <div className={card}>No reviews yet. Customer reviews are not collected on the website at the moment.</div>;
}

export function Profile() {
  const { data, setData, message, save } = useSellerData("profile");
  if (!data) return <p>{message || "Loading…"}</p>;
  return (
    <form className={`${card} max-w-xl space-y-3`} onSubmit={(e) => { e.preventDefault(); const { isOpen, ...rest } = data; save(rest); }}>
      {[["restaurantName", "Restaurant name"], ["phone", "Phone"], ["address", "Address"], ["about", "About your restaurant"]].map(([key, label]) => (
        <label key={key} className="block">{label}<input className={field} maxLength={300} value={data[key] || ""} onChange={(e) => setData({ ...data, [key]: e.target.value })} /></label>
      ))}
      <button className="bg-orange-500 text-white rounded-xl px-5 py-2">Save profile</button>
      <p role="status">{message}</p>
    </form>
  );
}

export function Settings() {
  const { data, setData, message, save } = useSellerData("profile");
  if (!data) return <p>{message || "Loading…"}</p>;
  return (
    <div className={`${card} max-w-xl`}>
      <label className="flex gap-3 items-center font-bold">
        <input type="checkbox" checked={data.isOpen !== false} onChange={(e) => { setData({ ...data, isOpen: e.target.checked }); save({ isOpen: e.target.checked }); }} />
        Restaurant is open for orders
      </label>
      <p className="text-neutral-500 mt-2">When closed, your dishes are hidden from customers.</p>
      <p role="status">{message}</p>
    </div>
  );
}
