const Lead = require("../models/Lead");
const httpError = require("../utils/httpError");

async function createLead(leadData) {
  return Lead.create(leadData);
}

async function listLeads() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(todayStart);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [leads, todayFollowUps] = await Promise.all([
    Lead.find().sort({ createdAt: -1 }).limit(500).lean(),
    Lead.find({ followUpDate: { $gte: todayStart, $lt: tomorrow } }).sort({ followUpDate: 1 }).limit(200).lean(),
  ]);
  return { leads, todayFollowUps };
}

async function updateLead(id, updates) {
  const lead = await Lead.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });
  if (!lead) throw httpError(404, "Lead not found");
  return lead;
}

module.exports = { createLead, listLeads, updateLead };
