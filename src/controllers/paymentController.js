const paymentService = require("../services/paymentService");
const { validatePaymentVerification } = require("../utils/validators");

async function verifyCheckoutPayment(req, res) {
  const details = validatePaymentVerification(req.body);
  const result = await paymentService.verifyCheckoutPayment(req.user._id, details);
  res.json({ success: true, ...result });
}

async function paymentWebhook(req, res) {
  const result = await paymentService.processWebhook(
    req.body,
    req.get("X-Razorpay-Signature")
  );
  res.json({ success: true, ...result });
}

module.exports = { verifyCheckoutPayment, paymentWebhook };
