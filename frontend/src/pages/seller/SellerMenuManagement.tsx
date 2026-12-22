import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useStore } from '../../context/StoreContext';

const CATEGORIES = ["Salad", "Rolls", "Deserts", "Sandwich", "Cake", "Pure Veg", "Pasta", "Noodles", "Pizza", "Main Course", "Rice", "Dessert", "Beverages"];
const EMPTY = { name: "", description: "", price: "", category: "Salad" };

const SellerMenuManagement = () => {
    const { url, token, fetchFoodList } = useStore();
    const [foods, setFoods] = useState([]);
    const [form, setForm] = useState(EMPTY);
    const [image, setImage] = useState<File | null>(null);
    const [editId, setEditId] = useState("");
    const [fileKey, setFileKey] = useState(0);
    const [search, setSearch] = useState("");
    const [busy, setBusy] = useState(false);
    const config = { headers: { token } };

    const load = () =>
        axios.get(`${url}/api/seller/foods`, config)
            .then((response) => setFoods(response.data.data || []))
            .catch((error) => console.error("Error loading menu:", error));

    useEffect(() => { load(); }, [token]);

    const reset = () => {
        setForm(EMPTY);
        setImage(null);
        setEditId("");
        setFileKey((k) => k + 1);
    };

    const run = async (request) => {
        setBusy(true);
        try {
            await request();
            await load();
            fetchFoodList();
            return true;
        } catch (error) {
            alert(error.response?.data?.message || "Something went wrong");
            return false;
        } finally {
            setBusy(false);
        }
    };

    const save = async (event) => {
        event.preventDefault();
        const ok = await run(() => {
            if (editId) return axios.post(`${url}/api/seller/foods/update`, { ...form, id: editId }, config);
            const data = new FormData();
            Object.entries(form).forEach(([key, value]) => data.append(key, value));
            if (image) data.append("image", image);
            return axios.post(`${url}/api/seller/foods/add`, data, config);
        });
        if (ok) reset();
    };

    const edit = (food) => {
        setEditId(food._id);
        setForm({ name: food.name, description: food.description, price: String(food.price), category: food.category });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const remove = (id) => {
        if (window.confirm("Remove this dish?")) {
            run(() => axios.post(`${url}/api/seller/foods/remove`, { id }, config));
        }
    };

    const set = (event) => setForm({ ...form, [event.target.name]: event.target.value });
    const input = "p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-900 dark:text-white";

    return (
        <div className="space-y-6">
            <form onSubmit={save} className="bg-white dark:bg-neutral-900 rounded-3xl p-6 grid sm:grid-cols-2 gap-3">
                <h2 className="sm:col-span-2 text-xl font-black text-neutral-900 dark:text-white">{editId ? "Edit dish" : "Add a dish"}</h2>
                <input required name="name" placeholder="Dish name" value={form.name} onChange={set} className={input} />
                <input required name="price" type="number" min="1" placeholder="Price (₹)" value={form.price} onChange={set} className={input} />
                <select name="category" value={form.category} onChange={set} className={input}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {!editId && (
                    <input key={fileKey} required type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImage(e.target.files?.[0] || null)} className={input} />
                )}
                <textarea required name="description" placeholder="Description" value={form.description} onChange={set} className={`${input} sm:col-span-2`} />
                <button disabled={busy} className="py-3 rounded-xl bg-orange-500 text-white font-bold">{busy ? "Please wait..." : editId ? "Save changes" : "Add dish"}</button>
                {editId && <button type="button" onClick={reset} className="py-3 rounded-xl border border-neutral-300 text-neutral-500">Cancel</button>}
            </form>

            {foods.length === 0 && <p className="text-neutral-500">No dishes yet</p>}
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your menu" className="w-full border rounded-xl px-3 py-2 bg-transparent dark:text-white" />
            {!foods.length && <p className="text-neutral-500">No dishes yet. Add your first one above.</p>}
            {foods.filter((f) => f.name.toLowerCase().includes(search.toLowerCase())).map((food) => (
                <div key={food._id} className="bg-white dark:bg-neutral-900 rounded-2xl p-4 flex flex-wrap items-center gap-4">
                    <img src={`${url}/images/${food.image}`} alt={food.name} className="w-16 h-16 rounded-xl object-cover" />
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-neutral-900 dark:text-white truncate">{food.name}</p>
                        <p className="text-sm text-neutral-500">{food.category} · ₹{food.price}</p>
                    </div>
                    <label className="text-sm text-neutral-500">Offer
                        <select value={food.discount || 0} disabled={busy} className="ml-1 border rounded-lg p-1 bg-transparent"
                            onChange={(e) => run(() => axios.post(`${url}/api/seller/foods/discount`, { id: food._id, discount: Number(e.target.value) }, config))}>
                            {[0, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70].map((d) => <option key={d} value={d}>{d ? `${d}% off` : "None"}</option>)}
                        </select>
                    </label>
                    <button disabled={busy} className={food.available === false ? "text-red-500 font-bold" : "text-green-600 font-bold"}
                        onClick={() => run(() => axios.post(`${url}/api/seller/foods/availability`, { id: food._id, available: food.available === false }, config))}>
                        {food.available === false ? "Out of stock" : "In stock"}
                    </button>
                    <button onClick={() => edit(food)} className="text-orange-500 font-bold">Edit</button>
                    <button onClick={() => remove(food._id)} className="text-red-500 font-bold">Delete</button>
                </div>
            ))}
        </div>
    );
};

export default SellerMenuManagement;
