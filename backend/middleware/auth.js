import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
    const { token } = req.headers;
    if (!token) {
        return res.status(401).json({ success: false, message: "Not Authorized Login Again" });
    }
    try {
        const token_decode = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = token_decode.id;
        // Also set req.body.userId for backward compatibility, ensuring req.body exists
        if (!req.body) req.body = {};
        req.body.userId = token_decode.id;
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: "Session expired. Login again" });
    }
}

export default authMiddleware;
