const Comment = require("../models/Comment");
const Task = require("../models/Task");

const { isValidObjectId } = require("../utils/validators");
const { idStr, getAuthorizedProject } = require("../utils/projectAccess");
const { recordActivity } = require("../utils/activity");
const { createNotifications } = require("../utils/notify");

async function loadAuthorizedTask(taskId, user) {
  if (!isValidObjectId(String(taskId || ""))) {
    const err = new Error("Invalid task ID");
    err.status = 400;
    throw err;
  }

  const task = await Task.findById(taskId);
  if (!task) {
    const err = new Error("Task not found");
    err.status = 404;
    throw err;
  }

  const project = await getAuthorizedProject(idStr(task.project), user);
  return { task, project };
}

// GET /api/tasks/:taskId/comments
exports.getTaskComments = async (req, res) => {
  try {
    const { task } = await loadAuthorizedTask(req.params.taskId, req.user);

    const rows = await Comment.find({ task: task._id })
      .populate("author", "name email role")
      .sort({ createdAt: 1 })
      .lean();

    const topLevel = [];
    const replyMap = new Map();

    for (const row of rows) {
      if (!row.parentComment) {
        const entry = { ...row, replies: [] };
        topLevel.push(entry);
        replyMap.set(String(row._id), entry);
      }
    }

    for (const row of rows) {
      if (row.parentComment) {
        const parent = replyMap.get(String(row.parentComment));
        if (parent) {
          parent.replies.push(row);
        }
      }
    }

    return res.json({
      comments: topLevel,
      total: rows.length,
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to load comments" });
  }
};

// POST /api/tasks/:taskId/comments
exports.addComment = async (req, res) => {
  try {
    const { task, project } = await loadAuthorizedTask(
      req.params.taskId,
      req.user
    );

    const { content, parentComment = null } = req.body || {};
    const cleanContent = String(content || "").trim();

    if (!cleanContent || cleanContent.length > 2000) {
      return res.status(400).json({
        message: "Comment text is required (max 2000 characters)",
      });
    }

    let parentDoc = null;
    if (parentComment) {
      if (!isValidObjectId(String(parentComment))) {
        return res.status(400).json({ message: "Invalid parent comment ID" });
      }

      parentDoc = await Comment.findOne({
        _id: parentComment,
        task: task._id,
      });

      if (!parentDoc) {
        return res.status(404).json({ message: "Parent comment not found" });
      }

      // Enforce one-level threaded replies
      if (parentDoc.parentComment) {
        return res.status(400).json({
          message: "Only one level of threaded replies is supported",
        });
      }
    }

    const comment = await Comment.create({
      task: task._id,
      project: project._id,
      author: req.user._id,
      content: cleanContent,
      parentComment: parentDoc ? parentDoc._id : null,
    });

    await recordActivity({
      project: project._id,
      task: task._id,
      actor: req.user._id,
      action: "comment_added",
      summary: parentDoc
        ? `${req.user.name} replied to a comment on "${task.title}"`
        : `${req.user.name} commented on "${task.title}"`,
    });

    const notifications = [];

    if (parentDoc) {
      notifications.push({
        recipient: parentDoc.author,
        actor: req.user._id,
        type: "comment_reply",
        title: "New Reply on Your Comment",
        message: `${req.user.name} replied on "${task.title}": ${cleanContent.slice(0, 100)}`,
        project: project._id,
        task: task._id,
      });
    }

    const stakeholders = [task.assignee, task.createdBy].filter(Boolean);
    for (const recipient of stakeholders) {
      notifications.push({
        recipient,
        actor: req.user._id,
        type: parentDoc ? "comment_reply" : "comment_added",
        title: parentDoc ? "New Comment Reply" : "New Task Comment",
        message: `${req.user.name} commented on "${task.title}": ${cleanContent.slice(0, 100)}`,
        project: project._id,
        task: task._id,
      });
    }

    await createNotifications(notifications);

    const populated = await Comment.findById(comment._id)
      .populate("author", "name email role")
      .lean();

    return res.status(201).json({ comment: populated });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to add comment" });
  }
};

// PATCH /api/comments/:id
exports.updateComment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid comment ID" });
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    await getAuthorizedProject(idStr(comment.project), req.user);

    if (idStr(comment.author) !== idStr(req.user._id)) {
      return res.status(403).json({
        message: "You can only edit your own comments",
      });
    }

    const cleanContent = String(req.body?.content || "").trim();
    if (!cleanContent || cleanContent.length > 2000) {
      return res.status(400).json({
        message: "Comment text is required (max 2000 characters)",
      });
    }

    comment.content = cleanContent;
    comment.editedAt = new Date();
    await comment.save();

    const populated = await Comment.findById(comment._id)
      .populate("author", "name email role")
      .lean();

    return res.json({ comment: populated });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to update comment" });
  }
};

// DELETE /api/comments/:id
exports.deleteComment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid comment ID" });
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    await getAuthorizedProject(idStr(comment.project), req.user);

    const isAuthor = idStr(comment.author) === idStr(req.user._id);
    if (!isAuthor && req.user.role !== "admin") {
      return res.status(403).json({
        message: "You can only delete your own comments",
      });
    }

    await Promise.all([
      Comment.deleteMany({ parentComment: comment._id }),
      Comment.deleteOne({ _id: comment._id }),
    ]);

    return res.json({ message: "Comment deleted successfully" });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to delete comment" });
  }
};
