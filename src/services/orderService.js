const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const Product = require("../models/Product");
const Order = require("../models/Order");
const httpError = require("../utils/httpError");

async function restoreReservations(reservations) {
  for (const reservation of reservations) {
    await Product.updateOne(
      { _id: reservation.productId },
      { $inc: { stock: reservation.quantity } }
    );
  }
}

async function createOrder(userId, { quantities, address, paymentMethod }) {
  if (paymentMethod === "razorpay" &&
      (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)) {
    throw httpError(503, "Online payment is not configured; choose Cash on Delivery");
  }
  const reservations = [];
  let order;
  try {
    const orderItems = [];
    for (const [productId, quantity] of quantities) {
      const product = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { returnDocument: "after" }
      );
      if (!product) {
        throw httpError(409, "A product is unavailable or has insufficient stock. Refresh the catalogue and try again.");
      }
      reservations.push({ productId: product._id, quantity });
      orderItems.push({
        product: product._id,
        name: product.name,
        quantity,
        price: product.price,
      });
    }

    const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (!Number.isFinite(total) || total < 0 || !Number.isSafeInteger(Math.round(total * 100))) {
      throw httpError(400, "The order total is invalid");
    }
    order = await Order.create({
      user: userId,
      items: orderItems,
      total,
      address: Object.fromEntries(
        Object.entries(address).map(([key, value]) => [key, value.trim()])
      ),
      paymentMethod,
    });

    if (paymentMethod !== "razorpay") return { order };

    const gateway = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const razorpayOrder = await gateway.orders.create({
      amount: Math.round(total * 100),
      currency: "INR",
      receipt: String(order._id),
      notes: { orderId: String(order._id) },
    });
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();
    return { order, razorpayOrder, keyId: process.env.RAZORPAY_KEY_ID };
  } catch (error) {
    if (order) await Order.deleteOne({ _id: order._id });
    await restoreReservations(reservations);
    throw error;
  }
}

async function listCustomerOrders(userId) {
  return Order.find({ user: userId }).sort({ createdAt: -1 }).limit(200).lean();
}

async function listAllOrders() {
  return Order.find().populate("user", "name email").sort({ createdAt: -1 }).limit(500).lean();
}

async function changeOrderStatus(id, status) {
  const transitions = {
    Pending: ["Paid", "Cancelled"],
    Paid: ["Shipped", "Cancelled"],
    Shipped: ["Delivered", "Cancelled"],
    Delivered: [],
    Cancelled: [],
  };
  if (status !== "Cancelled") {
    const validPreviousStatuses = Object.keys(transitions)
      .filter((from) => transitions[from].includes(status));
    const update = { status };
    if (status === "Paid") {
      update.paymentStatus = "Paid";
      update.paidAt = new Date();
    }
    const order = await Order.findOneAndUpdate(
      { _id: id, status: { $in: validPreviousStatuses } },
      { $set: update },
      { returnDocument: "after", runValidators: true }
    );
    if (!order) throw httpError(409, "This order cannot transition to that status");
    return order;
  }

  const session = await mongoose.startSession();
  let cancelledOrder;
  try {
    await session.withTransaction(async () => {
      cancelledOrder = await Order.findOneAndUpdate(
        { _id: id, status: { $in: ["Pending", "Paid", "Shipped"] } },
        { $set: { status: "Cancelled", stockRestoredAt: new Date() } },
        { returnDocument: "after", session }
      );
      if (!cancelledOrder) return;
      for (const item of cancelledOrder.items) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity } },
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }
  if (!cancelledOrder) throw httpError(409, "This order cannot be cancelled");
  return cancelledOrder;
}

module.exports = { createOrder, listCustomerOrders, listAllOrders, changeOrderStatus };
