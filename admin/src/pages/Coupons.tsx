import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { api } from "../lib/api/api";

const empty = { code: "", percent: "", minOrder: "", expires: "" };
const fail = (e: any) => toast.error(e.response?.data?.message || "Something went wrong");

const Coupons = () => {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState(empty);
  const load = useCallback(() => { api.get("/api/admin/coupons").then((r) => setList(r.data.data)).catch(fail); }, []);
  useEffect(load, [load]);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    api.post("/api/admin/coupons", form).then(() => { setForm(empty); load(); toast.success("Coupon added"); }).catch(fail);
  };
  const field = (key: keyof typeof empty, label: string, type = "text", required = false) => (
    <label>{label} <input type={type} required={required} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  );
  return (
    <div style={{ overflowX: "auto" }}>
      <h2>Coupons</h2>
      <form onSubmit={add} style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        {field("code", "Code", "text", true)}
        {field("percent", "Percent off", "number", true)}
        {field("minOrder", "Minimum order ₹", "number")}
        {field("expires", "Last day", "date")}
        <button className="btn btn-primary">Add coupon</button>
      </form>
      <table style={{ width: "100%", textAlign: "left" }}>
        <thead><tr><th>Code</th><th>Off</th><th>Minimum</th><th>Last day</th><th>Active</th><th></th></tr></thead>
        <tbody>{list.map((c) => (
          <tr key={c._id}>
            <td>{c.code}</td><td>{c.percent}%</td><td>₹{c.minOrder}</td>
            <td>{c.expires ? new Date(c.expires).toLocaleDateString("en-IN") : "No end"}</td>
            <td><input type="checkbox" checked={c.active} onChange={(e) => api.patch(`/api/admin/coupons/${c._id}`, { active: e.target.checked }).then(load).catch(fail)} /></td>
            <td><button className="btn" onClick={() => api.delete(`/api/admin/coupons/${c._id}`).then(load).catch(fail)}>Delete</button></td>
          </tr>))}</tbody>
      </table>
    </div>
  );
};
export default Coupons;
