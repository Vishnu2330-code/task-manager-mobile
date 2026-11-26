const Notification = require("../models/Notification");
const { isValidObjectId, parsePagination } = require("../utils/validators");

// GET /api/notifications
exports.getNotifications = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, {
      page: 1,
      limit: 20,
      maxLimit: 50,
    });

    const filter = { recipient: req.user._id };
    if (req.query.unreadOnly === "true") {
      filter.read = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate("actor", "name email role")
        .populate("project", "name")
        .populate("task", "title status")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: req.user._id, read: false }),
    ]);

    return res.json({
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Get notifications error:", error);
    return res.status(500).json({ message: "Failed to load notifications" });
  }
};

// GET /api/notifications/unread-count
exports.getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });
    return res.json({ unreadCount });
  } catch (error) {
    console.error("Unread count error:", error);
    return res.status(500).json({ message: "Failed to load unread count" });
  }
};

// PATCH /api/notifications/:id/read
exports.markAsRead = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notification ID" });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { read: true, readAt: new Date() } },
      { returnDocument: "after" }
    )
      .populate("actor", "name email role")
      .populate("project", "name")
      .populate("task", "title status")
      .lean();

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    return res.json({ notification, unreadCount });
  } catch (error) {
    console.error("Mark read error:", error);
    return res
      .status(500)
      .json({ message: "Failed to mark notification as read" });
  }
};

// PATCH /api/notifications/read-all
exports.markAllAsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true, readAt: new Date() } }
    );

    return res.json({
      message: "All notifications marked as read",
      modifiedCount: result.modifiedCount || 0,
      unreadCount: 0,
    });
  } catch (error) {
    console.error("Mark all read error:", error);
    return res
      .status(500)
      .json({ message: "Failed to mark notifications as read" });
  }
};
