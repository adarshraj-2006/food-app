import axios from "axios";


const BASE_URL = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? "https://food-app-o80r.onrender.com" : "http://localhost:4000")).replace(/\/$/, "");


export const url = BASE_URL;
export const imageUrl = `${BASE_URL}/images`;

export const api = axios.create({
    baseURL: BASE_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.token = token;
    }
    return config;
});

// An expired or invalid token sends the admin back to the login page
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && error.config?.headers?.token) {
            localStorage.removeItem("token");
        }
        return Promise.reject(error);
    }
);
