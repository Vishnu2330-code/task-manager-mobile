const express = require("express");
const router = express.Router();

const authenticate = require("../middleware/authMiddleware");
const notificationController = require("../controllers/notificationController");

router.use(authenticate);

router.get("/", notificationController.getNotifications);
router.get("/unread-count", notificationController.getUnreadCount);
router.patch("/read-all", notificationController.markAllAsRead);
router.patch("/:id/read", notificationController.markAsRead);

module.exports = router;
