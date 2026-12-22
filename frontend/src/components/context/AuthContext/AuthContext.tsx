// AuthContext.jsx
// Handles authentication state and actions

import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";
import { useStore } from "../../../context/StoreContext";
import { API_URL } from "../../../config";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const { token, startSession, endSession } = useStore();
  // Read the saved user straight away so a page refresh does not look logged out
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem("authUser");
    return storedUser && localStorage.getItem("token") ? JSON.parse(storedUser) : null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [redirectPath, setRedirectPath] = useState(null);

  // Log out if the server says the saved token is no longer valid
  useEffect(() => {
    const id = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && error.config?.headers?.token) {
          endSession();
          setUser(null);
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(id);
  }, [endSession]);

  // Login
  const login = async (email, password) => {
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_URL}/api/user/login`, { email, password });

      if (response.data.success) {
        const { token: newToken, user: loggedInUser, isAdmin } = response.data.data;
        const userData = {
          ...loggedInUser,
          role: isAdmin ? "admin" : loggedInUser.isSeller ? "seller" : "user",
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(loggedInUser.name)}&background=f97316&color=fff`
        };

        await startSession(newToken);
        localStorage.setItem("authUser", JSON.stringify(userData));
        setUser(userData);
        return userData;
      } else {
        throw new Error(response.data.message);
      }
    } catch (error) {
      console.error("Login failed:", error);
      throw error.response ? error.response.data : error;
    } finally {
      setIsLoading(false);
    }
  };

  // Signup
  const signup = async (name, email, password, restaurantName = "") => {
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_URL}/api/user/register`, {
        name, email, password,
        ...(restaurantName ? { role: "seller", restaurantName } : {})
      });

      if (response.data.success) {
        const { token: newToken, user: newUser } = response.data.data;
        const userData = {
          ...newUser,
          role: newUser.isSeller ? "seller" : "user",
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(newUser.name)}&background=f97316&color=fff`
        };

        await startSession(newToken);
        localStorage.setItem("authUser", JSON.stringify(userData));
        setUser(userData);
        return userData;
      } else {
        throw new Error(response.data.message);
      }
    } catch (error) {
      console.error("Signup failed:", error);
      throw error.response ? error.response.data : error;
    } finally {
      setIsLoading(false);
    }
  };

  // Logout
  const logout = () => {
    setUser(null);
    endSession();
  };

  const value = {
    user,
    isAuthenticated: !!user && !!token,
    isLoading,
    redirectPath,
    setRedirectPath,
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook
export const useAuth = () => {
  return useContext(AuthContext);
};

export default AuthContext;
