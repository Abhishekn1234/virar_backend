
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. Token missing."
    });
  }

  let decoded;
  try {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
    decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
  const user = await User.findById(decoded.id);
  if (!user) {
    return res.status(401).json({ success: false, message: "User not found" });
  }
  req.user = user;
  next();
};

module.exports = { protect };
