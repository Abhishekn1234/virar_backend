const productService = require("../services/productService");
const { validateObjectId, validateProductInput } = require("../utils/validators");

async function listProducts(req, res) {
  const products = await productService.listProducts(req.query);
  res.json({ success: true, products });
}

async function getProduct(req, res) {
  validateObjectId(req.params.id, "product");
  const product = await productService.getProduct(req.params.id);
  res.json({ success: true, product });
}

async function createProduct(req, res) {
  const product = await productService.createProduct(validateProductInput(req.body));
  res.status(201).json({ success: true, product });
}

async function updateProduct(req, res) {
  validateObjectId(req.params.id, "product");
  const productData = validateProductInput(req.body, true);
  const product = await productService.updateProduct(req.params.id, productData);
  res.json({ success: true, product });
}

async function deleteProduct(req, res) {
  validateObjectId(req.params.id, "product");
  await productService.deleteProduct(req.params.id);
  res.json({ success: true, message: "Product deleted" });
}

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };
