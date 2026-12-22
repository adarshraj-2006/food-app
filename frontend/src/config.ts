// One place for the backend address
export const API_URL = (
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:4000" : "")
).replace(/\/$/, "");

// Keep these equal to backend/config/constants.js (the server decides the final amount)
export const DELIVERY_CHARGE = 40;
export const PLATFORM_FEE = 5;
