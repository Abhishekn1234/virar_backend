const express = require("express");
const { createStaffAccount } = require("../controllers/userController");
const { protect } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.post("/staff", protect, authorize("admin"), asyncHandler(createStaffAccount));

module.exports = router;
