const express = require("express");
const controller = require("../controllers/dashboardController");
const { protect } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.get("/", protect, authorize("admin"), asyncHandler(controller.getDashboard));

module.exports = router;
