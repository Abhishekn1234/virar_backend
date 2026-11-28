const authService = require("../services/authService");
const { validateStaffAccountInput } = require("../utils/validators");

async function createStaffAccount(req, res) {
  const staff = await authService.createStaffAccount(validateStaffAccountInput(req.body));
  res.status(201).json({ success: true, message: "Staff account created", staff });
}

module.exports = { createStaffAccount };
