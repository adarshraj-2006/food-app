
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import axios from "axios";

const MatchUrl = (
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:4000"
).replace(/\/$/, "");

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isAuthReady, setIsAuthReady] = useState(false);

    const [redirectPath, setRedirectPath] = useState(null);

    // Restore previously stored user information
    useEffect(() => {
        try {
            const storedUser = localStorage.getItem("authUser");
            const token = localStorage.getItem("token");

            if (storedUser && token) {
                const parsedUser = JSON.parse(storedUser);
                setUser(parsedUser);
            } else {
                localStorage.removeItem("authUser");
                localStorage.removeItem("token");
            }

        } catch (error) {
            console.error("Error restoring authentication:", error);

            localStorage.removeItem("authUser");
            localStorage.removeItem("token");

            setUser(null);

        } finally {
            setIsAuthReady(true);
        }
    }, []);

    // Common function to create frontend user data
    const createUserData = (loggedInUser, isAdmin = false) => {
        return {
            ...loggedInUser,

            role: isAdmin ? "admin" : "user",

            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(
                loggedInUser.name || "User"
            )}&background=f97316&color=fff`
        };
    };

    // Login
    const login = async (email, password) => {

        setIsLoading(true);

        try {
            const response = await axios.post(
                `${MatchUrl}/api/user/login`,
                {
                    email,
                    password
                }
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Login failed"
                );
            }

            const {
                token,
                user: loggedInUser,
                isAdmin
            } = response.data.data || {};

            if (!token || !loggedInUser) {
                throw new Error("Invalid login response from server");
            }

            const userData = createUserData(
                loggedInUser,
                isAdmin
            );

            localStorage.setItem("token", token);

            localStorage.setItem(
                "authUser",
                JSON.stringify(userData)
            );

            setUser(userData);

            console.log("Login successful:", userData);

            return userData;

        } catch (error) {

            console.error("Login failed:", error);

            const message =
                error.response?.data?.message ||
                error.message ||
                "Login failed. Please try again.";

            throw new Error(message);

        } finally {
            setIsLoading(false);
        }
    };

    // Signup
    const signup = async (name, email, password) => {

        setIsLoading(true);

        try {
            const response = await axios.post(
                `${MatchUrl}/api/user/register`,
                {
                    name,
                    email,
                    password
                }
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Signup failed"
                );
            }

            const {
                token,
                user: newUser
            } = response.data.data || {};

            if (!token || !newUser) {
                throw new Error("Invalid signup response from server");
            }

            const userData = createUserData(newUser);

            localStorage.setItem("token", token);

            localStorage.setItem(
                "authUser",
                JSON.stringify(userData)
            );

            setUser(userData);

            console.log("Signup successful:", userData);

            return userData;

        } catch (error) {

            console.error("Signup failed:", error);

            const message =
                error.response?.data?.message ||
                error.message ||
                "Signup failed. Please try again.";

            throw new Error(message);

        } finally {
            setIsLoading(false);
        }
    };

    // Logout
    const logout = () => {

        setUser(null);

        localStorage.removeItem("authUser");
        localStorage.removeItem("token");

        setRedirectPath(null);
    };

    const value = {
        user,

        isAuthenticated: !!user,

        isLoading,
        isAuthReady,

        redirectPath,
        setRedirectPath,

        login,
        signup,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom authentication hook
export const useAuth = () => {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
};

export default AuthContext;
