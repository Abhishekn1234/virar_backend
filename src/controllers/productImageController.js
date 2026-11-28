const productImageService = require("../services/productImageService");

async function uploadProductImage(req, res) {
  const result = await productImageService.saveProductImage(req.file);
  res.status(201).json({ success: true, ...result });
}

module.exports = { uploadProductImage };
