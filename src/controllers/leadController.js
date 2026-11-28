const leadService = require("../services/leadService");
const { validateLeadInput, validateLeadUpdate, validateObjectId } = require("../utils/validators");

async function createLead(req, res) {
  const lead = await leadService.createLead(validateLeadInput(req.body));
  res.status(201).json({ success: true, lead });
}

async function listLeads(req, res) {
  const { leads, todayFollowUps } = await leadService.listLeads();
  res.json({ success: true, leads, todayFollowUps });
}

async function updateLead(req, res) {
  validateObjectId(req.params.id, "lead");
  const updates = validateLeadUpdate(req.body);
  const lead = await leadService.updateLead(req.params.id, updates);
  res.json({ success: true, lead });
}

module.exports = { createLead, listLeads, updateLead };
