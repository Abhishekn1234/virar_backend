const crypto = require("node:crypto");
const Order = require("../models/Order");
const httpError = require("../utils/httpError");

function signaturesMatch(expected, received) {
  if (typeof received !== "string" || !/^[a-f0-9]{64}$/i.test(received)) return false;
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");
  return expectedBuffer.length === receivedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

async function verifyCheckoutPayment(userId, { orderId, razorpayOrderId, paymentId, signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw httpError(503, "Online payment is not configured");
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${paymentId}`)
    .digest("hex");
  if (!signaturesMatch(expected, signature)) {
    throw httpError(400, "Payment signature verification failed");
  }

  const order = await Order.findOne({ _id: orderId, user: userId, paymentMethod: "razorpay" });
  if (!order || order.razorpayOrderId !== razorpayOrderId) {
    throw httpError(404, "Matching payment order not found");
  }
  if (order.status === "Paid" && order.razorpayPaymentId === paymentId) {
    return { order, alreadyProcessed: true };
  }
  if (order.status !== "Pending") {
    throw httpError(409, "This order is no longer awaiting payment");
  }

  const paidOrder = await Order.findOneAndUpdate(
    { _id: order._id, status: "Pending", razorpayOrderId },
    {
      $set: {
        status: "Paid",
        paymentStatus: "Paid",
        razorpayPaymentId: paymentId,
        paidAt: new Date(),
      },
    },
    { new: true }
  );
  if (paidOrder) return { order: paidOrder };

  const current = await Order.findById(order._id);
  if (current?.status === "Paid" && current.razorpayPaymentId === paymentId) {
    return { order: current, alreadyProcessed: true };
  }
  throw httpError(409, "Order payment was already processed differently");
}

async function processWebhook(rawBody, signature) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) throw httpError(503, "Payment webhook is not configured");
  if (!Buffer.isBuffer(rawBody) || !signature) {
    throw httpError(400, "Missing raw webhook body or signature");
  }
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  if (!signaturesMatch(expected, signature)) throw httpError(400, "Invalid webhook signature");

  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw httpError(400, "Invalid webhook JSON");
  }
  if (event.event !== "payment.captured") return { ignored: true };

  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id || !payment?.id) {
    throw httpError(400, "Webhook is missing payment identifiers");
  }
  const pendingOrder = await Order.findOne({
    razorpayOrderId: payment.order_id,
    paymentMethod: "razorpay",
    status: "Pending",
  });
  if (!pendingOrder) {
    const alreadyProcessed = await Order.findOne({
      razorpayOrderId: payment.order_id,
      paymentMethod: "razorpay",
      status: "Paid",
      razorpayPaymentId: payment.id,
    }).select("_id");
    if (alreadyProcessed) return { alreadyProcessed: true };
    console.error(`Captured payment ${payment.id} has no matching pending order`);
    throw httpError(409, "No pending order matches this payment");
  }
  if (payment.currency !== "INR" || payment.amount !== Math.round(pendingOrder.total * 100)) {
    console.error(`Captured payment ${payment.id} does not match order ${pendingOrder._id}`);
    throw httpError(409, "Captured amount does not match the order");
  }

  const order = await Order.findOneAndUpdate(
    { _id: pendingOrder._id, status: "Pending" },
    {
      $set: {
        status: "Paid",
        paymentStatus: "Paid",
        razorpayPaymentId: payment.id,
        paidAt: new Date(),
      },
    },
    { new: true }
  );
  if (order) return { orderId: order._id };
  const alreadyProcessed = await Order.findOne({
    _id: pendingOrder._id,
    status: "Paid",
    razorpayPaymentId: payment.id,
  }).select("_id");
  if (alreadyProcessed) return { alreadyProcessed: true };
  throw httpError(409, "Order payment was already processed differently");
}

module.exports = { verifyCheckoutPayment, processWebhook };
