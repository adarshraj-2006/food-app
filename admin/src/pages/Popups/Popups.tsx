import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { api } from "../../lib/api/api";

const Popups = () => {
  const [form, setForm] = useState({ title: "", message: "", active: true });
  useEffect(() => {
    api.get("/api/popup").then((r) => { const p = r.data.data; if (p) setForm({ title: p.title, message: p.message, active: p.active }); })
      .catch(() => toast.error("Could not load the popup"));
  }, []);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    api.post("/api/popup", form).then(() => toast.success("Popup saved"))
      .catch((err) => toast.error(err.response?.data?.message || "Popup was not saved"));
  };
  return (
    <form onSubmit={save} style={{ maxWidth: 480, display: "grid", gap: 12 }}>
      <label>Title<input style={{ width: "100%" }} maxLength={80} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
      <label>Message<textarea style={{ width: "100%" }} maxLength={300} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
      <label><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Show to customers</label>
      <button className="btn btn-primary" type="submit">Save popup</button>
    </form>
  );
};
export default Popups;
