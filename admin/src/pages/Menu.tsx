import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { api } from "../lib/api/api";

const Menu = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [pay, setPay] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const load = useCallback(() => {
    api.get("/api/admin/foods", { params: { page, search } })
      .then((r) => { setRows(r.data.data); setPages(r.data.pages); })
      .catch(() => toast.error("Could not load dishes"));
  }, [page, search]);
  useEffect(load, [load]);
  useEffect(() => { api.get("/api/admin/payments").then((r) => setPay(r.data.data)).catch(() => toast.error("Could not load payments")); }, []);
  const change = (id: string, body: object) =>
    api.patch(`/api/admin/foods/${id}`, body).then(() => { toast.success("Saved"); load(); }).catch(() => toast.error("Not saved"));
  return (
    <div style={{ overflowX: "auto" }}>
      <h2>Payments</h2>
      <ul>{pay.map((p) => <li key={JSON.stringify(p._id)}>{p._id.method === "cod" ? "Cash on delivery" : p._id.test ? "Online (test)" : "Online"}, {p._id.paid ? "received" : "pending"}: {p.count} orders, ₹{p.amount.toFixed(2)}</li>)}</ul>
      <h2>All dishes</h2>
      <input placeholder="Search dishes" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      <table style={{ width: "100%", textAlign: "left" }}>
        <thead><tr><th>Dish</th><th>Seller</th><th>Price (₹)</th><th>Visible</th></tr></thead>
        <tbody>{rows.map((f) => (
          <tr key={f._id}>
            <td>{f.name}</td><td>{f.sellerName || "Admin"}</td>
            <td><input type="number" min="1" key={f.price} defaultValue={f.price} onBlur={(e) => Number(e.target.value) !== f.price && change(f._id, { price: Number(e.target.value) })} /></td>
            <td><input type="checkbox" checked={f.available !== false} onChange={(e) => change(f._id, { available: e.target.checked })} /></td>
          </tr>))}</tbody>
      </table>
      <button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button> Page {page} of {pages}{" "}
      <button className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>
  );
};
export default Menu;
