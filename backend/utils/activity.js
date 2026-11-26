const ActivityLog = require("../models/ActivityLog");

async function recordActivity({
  project,
  task = null,
  actor,
  action,
  summary,
  metadata = {},
}) {
  try {
    if (!project || !actor || !action || !summary) return null;

    return await ActivityLog.create({
      project,
      task,
      actor,
      action,
      summary: String(summary).slice(0, 500),
      metadata,
    });
  } catch (error) {
    console.error("ActivityLog record error:", error.message);
    return null;
  }
}

module.exports = { recordActivity };
