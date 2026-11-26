const mongoose = require("mongoose");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidObjectId(id) {
  return (
    typeof id === "string" &&
    mongoose.Types.ObjectId.isValid(id) &&
    String(new mongoose.Types.ObjectId(id)) === id
  );
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function isValidEmail(email) {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 12 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePagination(query = {}, defaults = { page: 1, limit: 10, maxLimit: 50 }) {
  const page = Math.max(1, parseInt(query.page, 10) || defaults.page);
  const limit = Math.min(
    defaults.maxLimit || 50,
    Math.max(1, parseInt(query.limit, 10) || defaults.limit)
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function sanitizeLabels(labels) {
  if (!Array.isArray(labels)) return [];
  const unique = new Set();
  for (const item of labels) {
    const clean = String(item || "").trim();
    if (clean && clean.length <= 32) {
      unique.add(clean);
    }
    if (unique.size >= 10) break;
  }
  return Array.from(unique);
}

module.exports = {
  isValidObjectId,
  normalizeEmail,
  isValidEmail,
  isValidPassword,
  escapeRegex,
  parsePagination,
  sanitizeLabels,
};
