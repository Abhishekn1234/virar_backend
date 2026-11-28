const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [
        {
          product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
          name: { type: String, required: true },
          quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
          price: { type: Number, required: true, min: 0 },
        },
      ],
      required: true,
      validate: (items) => items.length > 0,
    },
    total: { type: Number, required: true, min: 0 },
    address: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      line: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      pin: { type: String, required: true, trim: true },
    },
    status: {
      type: String,
      enum: ["Pending", "Paid", "Shipped", "Delivered", "Cancelled"],
      default: "Pending",
    },
    paymentMethod: { type: String, enum: ["cod", "razorpay"], required: true },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed"],
      default: "Pending",
    },
    razorpayOrderId: { type: String, default: undefined, unique: true, sparse: true },
    razorpayPaymentId: { type: String, default: undefined, unique: true, sparse: true },
    paidAt: { type: Date, default: null },
    stockRestoredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ paymentStatus: 1, status: 1, paidAt: 1 });

module.exports = mongoose.model("Order", orderSchema);
