const express = require("express");
const controller = require("../controllers/orderController");
const { protect } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.post("/", protect, authorize("customer"), asyncHandler(controller.createOrder));
router.get("/mine", protect, authorize("customer"), asyncHandler(controller.listCustomerOrders));
router.get("/", protect, authorize("admin"), asyncHandler(controller.listAllOrders));
router.patch("/:id/status", protect, authorize("admin"), asyncHandler(controller.changeOrderStatus));

module.exports = router;
