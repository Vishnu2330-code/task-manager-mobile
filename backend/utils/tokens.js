const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const RefreshSession = require("../models/RefreshSession");

function createAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString() },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn:
        process.env.ACCESS_TOKEN_EXPIRES_IN || "15m",
      algorithm: "HS256",
    }
  );
}

function hashToken(token) {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

async function createRefreshToken(userId) {
  const token = crypto.randomBytes(48).toString("hex");

  await RefreshSession.create({
    user: userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ),
  });

  return token;
}

module.exports = {
  createAccessToken,
  createRefreshToken,
  hashToken,
};