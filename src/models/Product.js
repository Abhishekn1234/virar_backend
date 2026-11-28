const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, validate: Number.isInteger },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    image: { type: String, trim: true, required: true },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, name: 1 });
productSchema.index({ name: 1 });
productSchema.index({ stock: 1 });

module.exports = mongoose.model("Product", productSchema);
