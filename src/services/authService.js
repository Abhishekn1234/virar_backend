const jwt = require("jsonwebtoken");
const User = require("../models/User");
const httpError = require("../utils/httpError");

function createToken(id) {
  if (!process.env.JWT_SECRET) throw httpError(503, "Authentication is not configured");
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" });
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role };
}

async function registerCustomer({ name, email, phone, password }) {
  if (!process.env.JWT_SECRET) throw httpError(503, "Authentication is not configured");
  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({
    $or: [{ email: normalizedEmail }, { phone }],
  });
  if (existingUser) {
    throw httpError(409, existingUser.email === normalizedEmail
      ? "Email already registered"
      : "Mobile number already registered");
  }
  try {
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone,
      password,
      role: "customer",
    });
    return { token: createToken(user._id), user: publicUser(user) };
  } catch (error) {
    if (error.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0];
      throw httpError(409, duplicateField === "phone"
        ? "Mobile number already registered"
        : "Email already registered");
    }
    throw error;
  }
}

async function createStaffAccount({ name, email, password, role }) {
  if (!process.env.JWT_SECRET) throw httpError(503, "Authentication is not configured");
  if (!["admin", "sales"].includes(role)) throw httpError(400, "Invalid staff role");
  const normalizedEmail = email.toLowerCase().trim();
  try {
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
    });
    return publicUser(user);
  } catch (error) {
    if (error.code === 11000) throw httpError(409, "Email already registered");
    throw error;
  }
}

async function loginUser({ identifier, password }) {
  if (!process.env.JWT_SECRET) throw httpError(503, "Authentication is not configured");
  const field = identifier.includes("@") ? "email" : "phone";
  const user = await User.findOne({ [field]: identifier }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw httpError(401, "Invalid email or password");
  }
  return { token: createToken(user._id), user: publicUser(user) };
}

module.exports = { registerCustomer, createStaffAccount, loginUser, publicUser };
