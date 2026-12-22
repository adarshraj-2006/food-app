import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { api } from "../../lib/api/api";

const People = () => {
  const [list, setList] = useState<any[]>([]);
  useEffect(() => {
    api.get("/api/user/people").then((r) => setList(r.data.data))
      .catch(() => toast.error("Could not load people. Refresh to try again."));
  }, []);

  return (
    <div>
      {[false, true].map((seller) => (
        <section key={String(seller)} style={{ marginBottom: 32, overflowX: "auto" }}>
          <h2>{seller ? "Sellers" : "Customers"}</h2>
          <table style={{ width: "100%", textAlign: "left" }}>
            <thead><tr><th>Name</th><th>Email</th>{seller ? <><th>Restaurant</th><th>Status</th><th>Dishes</th></> : <><th>Phone</th><th>City</th></>}<th>Orders</th><th>{seller ? "Sales" : "Spent"}</th></tr></thead>
            <tbody>
              {list.filter((p) => p.seller === seller).map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td><td>{p.email}</td>
                  {seller ? <><td>{p.restaurant}</td><td>{p.approved ? "Approved" : "Not approved"}</td><td>{p.dishes}</td></> : <><td>{p.phone || "-"}</td><td>{p.city || "-"}</td></>}
                  <td>{p.orders}</td><td>₹{p.amount.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
};
export default People;
