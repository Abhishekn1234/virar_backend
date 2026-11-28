const Product = require("../models/Product");
const httpError = require("../utils/httpError");

async function listProducts(query) {
  const filter = {};
  if (typeof query.category === "string" && query.category !== "All") {
    filter.category = query.category.trim();
  }
  if (typeof query.search === "string" && query.search.trim()) {
    const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = ["name", "category", "description"].map((field) => ({
      [field]: { $regex: escaped, $options: "i" },
    }));
  }
  return Product.find(filter).sort({ name: 1 }).limit(200).lean();
}

async function getProduct(id) {
  const product = await Product.findById(id).lean();
  if (!product) throw httpError(404, "Product not found");
  return product;
}

async function createProduct(productData) {
  return Product.create(productData);
}

async function updateProduct(id, productData) {
  const product = await Product.findByIdAndUpdate(
    id,
    { $set: productData },
    { new: true, runValidators: true }
  );
  if (!product) throw httpError(404, "Product not found");
  return product;
}

async function deleteProduct(id) {
  const product = await Product.findByIdAndDelete(id);
  if (!product) throw httpError(404, "Product not found");
}

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };
