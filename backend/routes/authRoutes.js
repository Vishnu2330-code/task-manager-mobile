const express = require("express");
const router = express.Router();

const auth = require("../controllers/authController");
const authenticate = require("../middleware/authMiddleware");
const { authLimiter } = require("../middleware/rateLimiter");

router.post("/signup", authLimiter, auth.signup);
router.post("/login", authLimiter, auth.login);
router.post("/refresh", authLimiter, auth.refresh);
router.post("/logout", auth.logout);
router.post("/forgot-password", authLimiter, auth.forgotPassword);
router.post("/reset-password", authLimiter, auth.resetPassword);
router.get("/me", authenticate, auth.me);

module.exports = router;
