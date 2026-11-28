const orderService = require("../services/orderService");
const {
  validateOrderInput,
  validateOrderStatusInput,
  validateObjectId,
} = require("../utils/validators");

async function createOrder(req, res) {
  const orderInput = validateOrderInput(req.body);
  const result = await orderService.createOrder(req.user._id, orderInput);
  res.status(201).json({ success: true, ...result });
}

async function listCustomerOrders(req, res) {
  const orders = await orderService.listCustomerOrders(req.user._id);
  res.json({ success: true, orders });
}

async function listAllOrders(req, res) {
  const orders = await orderService.listAllOrders();
  res.json({ success: true, orders });
}

async function changeOrderStatus(req, res) {
  validateOrderStatusInput(req.params.id, req.body?.status);
  const order = await orderService.changeOrderStatus(req.params.id, req.body.status);
  res.json({ success: true, order });
}

module.exports = { createOrder, listCustomerOrders, listAllOrders, changeOrderStatus };
