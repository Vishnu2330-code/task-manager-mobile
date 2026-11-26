const express = require("express");
const router = express.Router();

const authenticate = require("../middleware/authMiddleware");
const taskController = require("../controllers/taskController");
const commentController = require("../controllers/commentController");
const activityController = require("../controllers/activityController");

router.use(authenticate);

router.get("/assigned-to-me", taskController.getAssignedToMeTasks);
router.get("/:id", taskController.getTaskById);
router.patch("/:id", taskController.updateTask);
router.delete("/:id", taskController.deleteTask);

// Task Comments & Activity
router.get("/:taskId/comments", commentController.getTaskComments);
router.post("/:taskId/comments", commentController.addComment);
router.get("/:id/activity", activityController.getTaskActivity);

module.exports = router;
