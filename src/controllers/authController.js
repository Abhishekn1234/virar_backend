const authService = require("../services/authService");
const { validateAuthInput } = require("../utils/validators");

async function register(req, res) {
  const result = await authService.registerCustomer(validateAuthInput(req.body, true));
  res.status(201).json({ success: true, message: "Registration successful", ...result });
}

async function login(req, res) {
  const result = await authService.loginUser(validateAuthInput(req.body));
  res.json({ success: true, message: "Login successful", ...result });
}

async function getMe(req, res) {
  res.json({ success: true, user: authService.publicUser(req.user) });
}

module.exports = { register, login, getMe };
