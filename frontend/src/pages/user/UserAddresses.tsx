import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const EMPTY = { firstName: "", lastName: "", email: "", street: "", city: "", state: "", zipcode: "", country: "", phone: "" };
const LABELS = { firstName: "First name", lastName: "Last name", email: "Email", street: "Street", city: "City", state: "State", zipcode: "Zip code", country: "Country", phone: "Phone" };

const UserAddresses = () => {
    const { url, token } = useStore();
    const [addresses, setAddresses] = useState([]);
    const [form, setForm] = useState(EMPTY);
    const [isOpen, setIsOpen] = useState(false);
    const [error, setError] = useState("");

    const send = async (request) => {
        setError("");
        try {
            const response = await request;
            setAddresses(response.data.data || []);
            return true;
        } catch (err) {
            setError(err.response?.data?.message || "Something went wrong. Please try again.");
            return false;
        }
    };

    useEffect(() => {
        if (token) send(axios.get(`${url}/api/user/addresses`, { headers: { token } }));
    }, [token]);

    const save = async (event) => {
        event.preventDefault();
        if (await send(axios.post(`${url}/api/user/addresses/add`, { address: form }, { headers: { token } }))) {
            setForm(EMPTY);
            setIsOpen(false);
        }
    };

    const remove = (addressId) => {
        if (window.confirm("Remove this address?")) {
            send(axios.post(`${url}/api/user/addresses/remove`, { addressId }, { headers: { token } }));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">My Addresses</h1>
                <button onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 font-medium">
                    <Plus className="w-4 h-4" />
                    {isOpen ? "Close" : "Add New"}
                </button>
            </div>

            {error && <p className="text-red-500 font-medium">{error}</p>}

            {isOpen && (
                <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white dark:bg-neutral-900 rounded-3xl p-6">
                    {Object.keys(EMPTY).map((name) => (
                        <input
                            key={name}
                            required
                            type={name === "email" ? "email" : "text"}
                            placeholder={LABELS[name]}
                            value={form[name]}
                            onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                            className="p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-900 dark:text-white"
                        />
                    ))}
                    <button type="submit" className="sm:col-span-2 py-3 bg-orange-500 text-white rounded-xl font-bold">Save Address</button>
                </form>
            )}

            {addresses.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-neutral-900 rounded-3xl border border-dashed border-neutral-300 dark:border-neutral-700">
                    <MapPin size={24} className="mx-auto mb-4 text-neutral-400" />
                    <p className="text-neutral-500 font-medium">No saved addresses found.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {addresses.map((a) => (
                        <div key={a._id} className="bg-white dark:bg-neutral-900 rounded-2xl p-5 flex justify-between gap-4 text-neutral-700 dark:text-neutral-300">
                            <div>
                                <p className="font-bold text-neutral-900 dark:text-white">{a.firstName} {a.lastName}</p>
                                <p>{a.street}, {a.city}</p>
                                <p>{a.state} {a.zipcode}, {a.country}</p>
                                <p>{a.phone}</p>
                            </div>
                            <button onClick={() => remove(a._id)} title="Remove address" className="self-start text-neutral-400 hover:text-red-500">
                                <Trash2 size={18} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default UserAddresses;
