const dashboardService = require("../services/dashboardService");

async function getDashboard(req, res) {
  const dashboard = await dashboardService.getDashboard();
  res.json({ success: true, dashboard });
}

module.exports = { getDashboard };
