import { createContext, useState, useEffect, useContext } from "react";
import axios from "axios";
import { API_URL } from "../config";

export const StoreContext = createContext(null);

export const StoreContextProvider = (props) => {
    const url = API_URL;

    const [food_list, setFoodList] = useState([]);
    const [cartItems, setCartItems] = useState({});
    const [token, setToken] = useState(() => localStorage.getItem("token") || "");
    const [isLoading, setIsLoading] = useState(true);
    const [isCartReady, setIsCartReady] = useState(false);

    // Add item to cart
    const addToCart = async (itemId) => {
        setCartItems((prev) => ({
            ...prev,
            [itemId]: prev[itemId] ? prev[itemId] + 1 : 1
        }));

        if (token) {
            try {
                await axios.post(
                    url + "/api/cart/add",
                    { itemId },
                    { headers: { token } }
                );
            } catch (err) {
                console.error("Add to cart failed:", err);
            }
        }
    };

    // Remove item from cart
    const removeFromCart = async (itemId) => {
        setCartItems((prev) => {
            const newCart = { ...prev };
            if (newCart[itemId] > 1) {
                newCart[itemId] -= 1;
            } else {
                delete newCart[itemId];
            }
            return newCart;
        });

        if (token) {
            try {
                await axios.post(
                    url + "/api/cart/remove",
                    { itemId },
                    { headers: { token } }
                );
            } catch (err) {
                console.error("Remove from cart failed:", err);
            }
        }
    };

    // Fetch food list
    const fetchFoodList = async () => {
        setIsLoading(true);
        try {
            const response = await axios.get(`${url}/api/food/list`);
            if (response.data.success) {
                setFoodList(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching food list:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // Load cart from backend
    const loadCartData = async (savedToken: string) => {
    try {
        const response = await axios.get(
            `${url}/api/cart/get`,
            {
                headers: {
                    token: savedToken
                }
            }
        );

        if (response.data.success) {
            setCartItems(response.data.data || {});
        } else {
            console.error("Cart API error:", response.data.message);
        }

    } catch (error) {
        console.error("Error loading cart:", error);
    }
};

    // Called after login or signup: keep the dishes picked as a guest
    const startSession = async (newToken: string) => {
        localStorage.setItem("token", newToken);
        const guestCart = token ? {} : cartItems;
        setToken(newToken);
        localStorage.removeItem("cartItems");
        try {
            const response = await axios.post(url + "/api/cart/merge", { items: guestCart }, { headers: { token: newToken } });
            setCartItems(response.data.data || {});
        } catch (error) {
            console.error("Error merging cart:", error);
        }
    };

    const endSession = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("authUser");
        localStorage.removeItem("cartItems");
        setToken("");
        setCartItems({});
    };

    // Initial load
    useEffect(() => {
        const loadData = async () => {
            await fetchFoodList();

            const savedToken = localStorage.getItem("token");
            if (savedToken) {
                await loadCartData(savedToken);
            } else {
                const savedCart = localStorage.getItem("cartItems");
                if (savedCart) {
                    setCartItems(JSON.parse(savedCart));
                }
            }
        };

        loadData().finally(() => setIsCartReady(true));
    }, []);

    // Save cart locally if not logged in
    useEffect(() => {
        if (!token) {
            localStorage.setItem("cartItems", JSON.stringify(cartItems));
        }
    }, [cartItems, token]);

    // Total price
    const getTotalCartAmount = () => {
        let totalAmount = 0;
        for (const itemId in cartItems) {
            const itemInfo = food_list.find(item => item._id === itemId);
            if (itemInfo) {
                totalAmount += itemInfo.price * cartItems[itemId];
            }
        }
        return totalAmount;
    };

    // Total quantity
    const getTotalItemCount = () => {
        let totalCount = 0;
        for (const itemId in cartItems) {
            totalCount += cartItems[itemId];
        }
        return totalCount;
    };

    const contextValue = {
        url,
        food_list,
        isLoading,
        isCartReady,
        fetchFoodList,
        cartItems,
        setCartItems,
        addToCart,
        removeFromCart,
        getTotalCartAmount,
        getTotalItemCount,
        token,
        startSession,
        endSession
    };

    return (
        <StoreContext.Provider value={contextValue}>
            {props.children}
        </StoreContext.Provider>
    );
};

// Custom hook
export const useStore = () => {
    const context = useContext(StoreContext);
    if (!context) {
        throw new Error("useStore must be used within a StoreContextProvider");
    }
    return context;
};

export default StoreContextProvider;
