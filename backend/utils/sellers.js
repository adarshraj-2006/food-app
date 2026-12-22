import userModel from "../models/userModel.js";

// sellers who are not approved (or were blocked): their dishes are hidden
export const hiddenSellerIds = async () => {
    const sellers = await userModel.find({ isSeller: true, sellerApproved: { $ne: true } });
    return sellers.map((seller) => String(seller._id));
};
