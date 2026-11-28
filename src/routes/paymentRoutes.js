const express = require("express");
const controller = require("../controllers/paymentController");
const { protect } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.post("/verify", protect, authorize("customer"), asyncHandler(controller.verifyCheckoutPayment));
router.post(
  "/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  asyncHandler(controller.paymentWebhook)
);

module.exports = router;
