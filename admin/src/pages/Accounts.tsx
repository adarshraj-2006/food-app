import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { api } from "../lib/api/api";

const fail = (e: any) => toast.error(e.response?.data?.message || "Something went wrong");

const Accounts = () => {
  const [type, setType] = useState("customer");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [rows, setRows] = useState<any[]>([]);
  const [edit, setEdit] = useState<any>(null);
  const [orders, setOrders] = useState<any[] | null>(null);
  const seller = type === "seller";
  const load = useCallback(() => {
    api.get("/api/admin/accounts", { params: { type, search, page } })
      .then((r) => { setRows(r.data.data); setPages(r.data.pages); }).catch(fail);
  }, [type, search, page]);
  useEffect(load, [load]);
  const change = (id: string, body: object) =>
    api.patch(`/api/admin/accounts/${id}`, body).then(() => { toast.success("Saved"); setEdit(null); load(); }).catch(fail);
  const open = (u: any) => {
    setEdit(u); setOrders(null);
    api.get(`/api/admin/accounts/${u._id}/orders`).then((r) => setOrders(r.data.data)).catch(fail);
  };
  const fields = seller ? ["name", "phone", "restaurantName", "address"] : ["name", "phone"];
  return (
    <div style={{ overflowX: "auto" }}>
      <h2>Customers and sellers</h2>
      <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); setEdit(null); }}>
        <option value="customer">Customers</option><option value="seller">Sellers</option>
      </select>{" "}
      <input placeholder="Search name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      <table style={{ width: "100%", textAlign: "left" }}>
        <thead><tr><th>Name</th><th>Email</th>{seller && <th>Approved</th>}<th>Suspended</th><th></th></tr></thead>
        <tbody>{rows.map((u) => (
          <tr key={u._id}>
            <td>{seller ? u.restaurantName : u.name}</td><td>{u.email}</td>
            {seller && <td><input type="checkbox" checked={!!u.sellerApproved} onChange={(e) => change(u._id, { sellerApproved: e.target.checked })} /></td>}
            <td><input type="checkbox" checked={!!u.suspended} onChange={(e) => change(u._id, { suspended: e.target.checked })} /></td>
            <td><button className="btn" onClick={() => open(u)}>View and edit</button></td>
          </tr>))}</tbody>
      </table>
      <button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button> Page {page} of {pages}{" "}
      <button className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
      {edit && (
        <form onSubmit={(e) => { e.preventDefault(); change(edit._id, Object.fromEntries(fields.map((k) => [k, edit[k] || ""]))); }} style={{ display: "grid", gap: 10, maxWidth: 480, marginTop: 24 }}>
          <h3>{edit.email}</h3>
          {fields.map((k) => <label key={k}>{k === "restaurantName" ? "Restaurant name" : k[0].toUpperCase() + k.slice(1)} <input value={edit[k] || ""} required={k === "name"} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></label>)}
          <div><button className="btn btn-primary">Save</button> <button type="button" className="btn" onClick={() => setEdit(null)}>Close</button></div>
          <h3>Recent orders</h3>
          {!orders ? <p>Loading...</p> : !orders.length ? <p>No orders yet.</p> : orders.map((o) => {
            const amount = seller ? o.items.filter((i: any) => i.sellerId === edit._id).reduce((t: number, i: any) => t + i.price * i.quantity, 0) : o.amount;
            return <p key={o._id}>{new Date(o.date).toLocaleDateString("en-IN")}: ₹{amount.toFixed(2)}, {o.paymentMethod === "cod" ? "COD" : "Online"}, {o.status}</p>;
          })}
        </form>
      )}
    </div>
  );
};
export default Accounts;
