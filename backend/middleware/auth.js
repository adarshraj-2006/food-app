import jwt from "jsonwebtoken";
import users from "../models/userModel.js";

const authMiddleware = async (req, res, next) => {
    const { token } = req.headers;
    if (!token) return res.status(401).json({ success: false, message: "Not Authorized Login Again" });
    let id;
    try { id = jwt.verify(token, process.env.JWT_SECRET).id; }
    catch { return res.status(401).json({ success: false, message: "Session expired. Login again" }); }
    try {
        // checked on every request, so a suspension takes effect at once
        if (await users.exists({ _id: id, suspended: true }))
            return res.status(403).json({ success: false, message: "Your account is suspended" });
        req.userId = id;
        if (!req.body) req.body = {};
        req.body.userId = id;
        next();
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
export default authMiddleware;
