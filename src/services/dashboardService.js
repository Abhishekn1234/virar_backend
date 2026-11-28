const Lead = require("../models/Lead");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");

async function getDashboard() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(todayStart);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const paidOrderFilter = {
    paymentStatus: "Paid",
    status: { $in: ["Paid", "Shipped", "Delivered"] },
  };
  const [
    totalOrders,
    totalOrdersToday,
    pendingOrders,
    revenueThisMonth,
    allTimeRevenue,
    totalLeads,
    leadsByStatus,
    newLeads,
    totalProducts,
    lowStockProducts,
    unitsInStock,
    totalCustomers,
    ordersByStatus,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: todayStart, $lt: tomorrow } }),
    Order.countDocuments({ status: "Pending" }),
    Order.aggregate([
      {
        $match: {
          paidAt: { $gte: monthStart, $lte: now },
          ...paidOrderFilter,
        },
      },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    Order.aggregate([
      { $match: { ...paidOrderFilter, paidAt: { $ne: null } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    Lead.countDocuments(),
    Lead.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Lead.countDocuments({ status: "New" }),
    Product.countDocuments(),
    Product.countDocuments({ stock: { $lte: 5 } }),
    Product.aggregate([{ $group: { _id: null, total: { $sum: "$stock" } } }]),
    User.countDocuments({ role: "customer" }),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const leadStatusCounts = Object.fromEntries(
    leadsByStatus.map(({ _id, count }) => [_id, count])
  );
  const orderStatusCounts = Object.fromEntries(
    ordersByStatus.map(({ _id, count }) => [_id, count])
  );

  return {
    totalOrdersToday,
    revenueThisMonth: revenueThisMonth[0]?.total || 0,
    newLeads,
    totalOrders,
    pendingOrders,
    allTimeRevenue: allTimeRevenue[0]?.total || 0,
    leads: {
      total: totalLeads,
      new: leadStatusCounts.New || 0,
      contacted: leadStatusCounts.Contacted || 0,
      converted: leadStatusCounts.Converted || 0,
      lost: leadStatusCounts.Lost || 0,
    },
    products: {
      total: totalProducts,
      lowStock: lowStockProducts,
      unitsInStock: unitsInStock[0]?.total || 0,
    },
    totalCustomers,
    ordersByStatus: {
      pending: orderStatusCounts.Pending || 0,
      paid: orderStatusCounts.Paid || 0,
      shipped: orderStatusCounts.Shipped || 0,
      delivered: orderStatusCounts.Delivered || 0,
      cancelled: orderStatusCounts.Cancelled || 0,
    },
  };
}

module.exports = { getDashboard };
