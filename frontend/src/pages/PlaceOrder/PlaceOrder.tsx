import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './PlaceOrder.css';
import MainLayout from '../../components/layout/MainLayout/MainLayout';
import { useStore } from '../../context/StoreContext';
import { DELIVERY_CHARGE, PLATFORM_FEE } from '../../config';

const PlaceOrder = () => {
  const { getTotalCartAmount, token, food_list, cartItems, setCartItems, isCartReady, url } = useStore();
  const navigate = useNavigate();

  const [data, setData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    street: "",
    city: "",
    state: "",
    zipcode: "",
    country: "",
    phone: ""
  });

  const [saved, setSaved] = useState([]);
  const [saveAddress, setSaveAddress] = useState(false);

  useEffect(() => {
    if (!token) return;
    axios.get(url + "/api/user/addresses", { headers: { token } })
      .then((response) => setSaved(response.data.data || []))
      .catch((error) => console.log(error));
  }, [token]);

  const useSaved = (address) => {
    const { _id, ...fields } = address;
    setData(fields);
  };

  const onChangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setData(data => ({ ...data, [name]: value }));
  }

  const [method, setMethod] = useState("online");
  const [isPaying, setIsPaying] = useState(false);
  const [success, setSuccess] = useState<object | null>(null);

  const placeOrder = async (event) => {
    event.preventDefault();
    const items = food_list
      .filter((item) => cartItems[item._id] > 0)
      .map((item) => ({ _id: item._id, quantity: cartItems[item._id] }));

    setIsPaying(true);
    try {
      if (saveAddress) {
        // a failure to save the address must not block the payment
        await axios.post(url + "/api/user/addresses/add", { address: data }, { headers: { token } })
          .catch((error) => console.log(error));
      }
      const response = await axios.post(url + "/api/order/place", { address: data, items, paymentMethod: method, coupon: discount ? applied.code : undefined }, { headers: { token } });
      if (!response.data.success) {
        alert(response.data.message || "Error placing order");
        return;
      }
      const { key_id, order_id, amount, currency, db_order_id, total } = response.data.data;

      if (method === "cod" || response.data.data.test) {
        const state = { orderId: db_order_id, total, paymentMethod: response.data.data.test ? "Online (test)" : "Cash on Delivery", address: `${data.street}, ${data.city}` };
        if (response.data.data.test) { setSuccess(state); return; }
        setCartItems({});
        navigate("/order-confirmation", { replace: true, state: { orderId: db_order_id, total, paymentMethod: response.data.data.test ? "Online (test)" : "Cash on Delivery", address: `${data.street}, ${data.city}` } });
        return;
      }

      // Razorpay Integration
      const options = {
        key: key_id,
        amount,
        currency,
        name: "Tomato",
        description: "Food Delivery Order",
        order_id,
        handler: async function (payment) {
          try {
            await axios.post(url + "/api/order/verify", {
              orderId: db_order_id,
              razorpay_payment_id: payment.razorpay_payment_id,
              razorpay_signature: payment.razorpay_signature
            }, { headers: { token } });
            setCartItems({});
            navigate("/order-confirmation", {
              replace: true,
              state: {
                orderId: db_order_id,
                total,
                paymentMethod: "Razorpay",
                address: `${data.street}, ${data.city}`
              }
            });
          } catch (error) {
            console.log(error);
            alert("We could not confirm your payment. If money was taken, contact support with payment ID " + payment.razorpay_payment_id);
          }
        },
        prefill: {
          name: `${data.firstName} ${data.lastName}`,
          email: data.email,
          contact: data.phone
        },
        theme: {
          color: "#ef4444"
        }
      };

      const rzp1 = new (window as any).Razorpay(options);
      rzp1.on('payment.failed', function (failure) {
        alert(failure.error.description);
      });
      rzp1.open();
    } catch (error) {
      console.log(error);
      alert(error.response?.data?.message || "Error placing order");
    } finally {
      setIsPaying(false);
    }
  }

  const subtotal = getTotalCartAmount();
  const deliveryFee = subtotal === 0 ? 0 : DELIVERY_CHARGE;
  const platformFee = subtotal === 0 ? 0 : PLATFORM_FEE;
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState({ code: "", discount: 0, subtotal: 0 });
  const [couponNote, setCouponNote] = useState("");
  // a changed cart must apply the coupon again
  const discount = applied.subtotal === subtotal ? applied.discount : 0;
  const total = Math.round((subtotal - discount + deliveryFee + platformFee) * 100) / 100;
  const applyCoupon = () => axios.post(url + "/api/coupon/check", { code, subtotal }, { headers: { token } })
    .then((r) => { setApplied({ code, discount: r.data.discount, subtotal }); setCouponNote(`You save ₹${r.data.discount}`); })
    .catch((e) => { setApplied({ code: "", discount: 0, subtotal: 0 }); setCouponNote(e.response?.data?.message || "Could not check the coupon"); });

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true, state: { from: { pathname: '/place-order' } } });
    } else if (isCartReady && Object.keys(cartItems).length === 0) {
      navigate('/cart');
    }
  }, [token, isCartReady]);

  return (
    <MainLayout>
      <form onSubmit={placeOrder} className="place-order">
        {/* ====== Left Side: Delivery Information ====== */}
        <div className="place-order-left">
          <p className="title">Delivery Information</p>

          {saved.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {saved.map((a) => (
                <button type="button" key={a._id} onClick={() => useSaved(a)} className="px-3 py-2 rounded-lg border border-neutral-300 text-sm">
                  {a.street}, {a.city}
                </button>
              ))}
            </div>
          )}

          {/* Name fields */}
          <div className="multifields">
            <input required name='firstName' onChange={onChangeHandler} value={data.firstName} type="text" placeholder="First Name" />
            <input required name='lastName' onChange={onChangeHandler} value={data.lastName} type="text" placeholder="Last Name" />
          </div>

          <input required name='email' onChange={onChangeHandler} value={data.email} type="email" placeholder="Email Address" />
          <input required name='street' onChange={onChangeHandler} value={data.street} type="text" placeholder="Street Address" />

          {/* City and State */}
          <div className="multifields">
            <input required name='city' onChange={onChangeHandler} value={data.city} type="text" placeholder="City" />
            <input required name='state' onChange={onChangeHandler} value={data.state} type="text" placeholder="State" />
          </div>

          {/* Zip and Country */}
          <div className="multifields">
            <input required name='zipcode' onChange={onChangeHandler} value={data.zipcode} type="text" placeholder="Zip Code" />
            <input required name='country' onChange={onChangeHandler} value={data.country} type="text" placeholder="Country" />
          </div>

          <input required name='phone' onChange={onChangeHandler} value={data.phone} type="text" placeholder="Phone" />

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} style={{ width: "auto", margin: 0 }} />
            Save this address
          </label>
        </div>

        {/* ====== Right Side: Cart Totals ====== */}
        <div className="place-order-right">
          <div className="cart-total">
            <h2>Cart Totals</h2>

            <div className="cart-total-details">
              <p>Subtotal</p>
              <p>₹{subtotal}</p>
            </div>
            <hr />

            <div className="cart-total-details">
              <p>Delivery Fee</p>
              <p>₹{deliveryFee}</p>
            </div>
            <hr />

            <div className="cart-total-details">
              <p>Platform Fee</p>
              <p>₹{platformFee}</p>
            </div>
            <hr />

            <div className="my-3 flex gap-2">
              <input aria-label="Coupon code" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
              <button type="button" onClick={applyCoupon} disabled={!code}>Apply</button>
            </div>
            {couponNote && <p className="text-sm">{discount || !applied.code ? couponNote : "Cart changed. Apply the coupon again."}</p>}
            <div className="cart-total-details">
              <p>Total</p>
              <p>₹{total}</p>
            </div>

            <fieldset className="my-4 flex gap-4">
              <legend className="font-medium">Payment method</legend>
              {[["online", "UPI, card or net banking"], ["cod", "Cash on delivery"]].map(([v, label]) => (
                <label key={v}><input type="radio" checked={method === v} onChange={() => setMethod(v)} /> {label}</label>
              ))}
            </fieldset>
            <button type="submit" disabled={isPaying}>{isPaying ? "PLEASE WAIT..." : "PROCEED TO PAYMENT"}</button>
          </div>
        </div>
      </form>
      {success && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4">
          <div className="max-w-sm w-full rounded-3xl bg-white p-8 text-center text-neutral-900">
            <div className="text-5xl text-green-600">✓</div>
            <h2 className="text-2xl font-bold">Payment successful</h2>
            <p className="my-4">Test mode: no money was charged.</p>
            <button autoFocus className="rounded-full bg-green-600 px-8 py-2 font-bold text-white" onClick={() => { setCartItems({}); navigate("/order-confirmation", { replace: true, state: success }); }}>View order</button>
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default PlaceOrder;
