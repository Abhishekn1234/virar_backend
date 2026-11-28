const express = require("express");
const controller = require("../controllers/leadController");
const { protect } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.post("/", protect, asyncHandler(controller.createLead));
router.get("/", protect, authorize("admin", "sales"), asyncHandler(controller.listLeads));
router.patch("/:id", protect, authorize("admin", "sales"), asyncHandler(controller.updateLead));

module.exports = router;
