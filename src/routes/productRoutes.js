const express = require("express");
const controller = require("../controllers/productController");
const { protect } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const asyncHandler = require("../utils/asyncHandler");
const multer = require("multer");
const httpError = require("../utils/httpError");
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(httpError(400, "Choose a PNG, JPEG, or WebP image"));
    }
    callback(null, true);
  },
});
const imageController = require("../controllers/productImageController");

const router = express.Router();

router.get("/", asyncHandler(controller.listProducts));
router.post(
  "/upload-image",
  protect,
  authorize("admin"),
  imageUpload.single("image"),
  asyncHandler(imageController.uploadProductImage)
);
router.get("/:id", asyncHandler(controller.getProduct));
router.post("/", protect, authorize("admin"), asyncHandler(controller.createProduct));
router.patch("/:id", protect, authorize("admin"), asyncHandler(controller.updateProduct));
router.delete("/:id", protect, authorize("admin"), asyncHandler(controller.deleteProduct));

module.exports = router;
