// overall order status from the status of each dish
export const overallStatus = (items, fallback) => {
    const statuses = items.map((item) => item.status || fallback).filter((s) => s !== "Cancelled");
    if (statuses.length === 0) return "Cancelled";
    if (statuses.every((s) => s === "Delivered")) return "Delivered";
    if (statuses.some((s) => s === "Out for Delivery" || s === "Delivered")) return "Out for Delivery";
    return "Food Processing";
};
