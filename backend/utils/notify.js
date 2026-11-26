const Notification = require("../models/Notification");

async function createNotification({
  recipient,
  actor = null,
  type,
  title,
  message,
  project = null,
  task = null,
}) {
  try {
    if (!recipient || !type || !title || !message) return null;

    // Never notify a user about their own action
    if (actor && String(recipient) === String(actor)) {
      return null;
    }

    return await Notification.create({
      recipient,
      actor,
      type,
      title: String(title).slice(0, 160),
      message: String(message).slice(0, 500),
      project,
      task,
    });
  } catch (error) {
    console.error("Notification create error:", error.message);
    return null;
  }
}

async function createNotifications(items = []) {
  const seen = new Set();
  const tasks = [];

  for (const item of items) {
    if (!item?.recipient) continue;
    const key = `${String(item.recipient)}:${item.type}:${String(item.task || "")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    tasks.push(createNotification(item));
  }

  return Promise.all(tasks);
}

module.exports = { createNotification, createNotifications };
