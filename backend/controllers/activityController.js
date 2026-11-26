const ActivityLog = require("../models/ActivityLog");
const Task = require("../models/Task");
const { isValidObjectId, parsePagination } = require("../utils/validators");
const {
  idStr,
  getAuthorizedProject,
  getAuthorizedProjectIds,
} = require("../utils/projectAccess");

// GET /api/projects/:id/activity
exports.getProjectActivity = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user);
    const { page, limit, skip } = parsePagination(req.query, {
      page: 1,
      limit: 20,
      maxLimit: 50,
    });

    const filter = { project: project._id };

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate("actor", "name email role")
        .populate("project", "name")
        .populate("task", "title status")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(filter),
    ]);

    return res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to load project activity" });
  }
};

// GET /api/activity
exports.getAllActivity = async (req, res) => {
  try {
    const projectIds = await getAuthorizedProjectIds(req.user);
    const { page, limit, skip } = parsePagination(req.query, {
      page: 1,
      limit: 20,
      maxLimit: 50,
    });

    const filter = { project: { $in: projectIds } };

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate("actor", "name email role")
        .populate("project", "name")
        .populate("task", "title status")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(filter),
    ]);

    return res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Get all activity error:", error);
    return res.status(500).json({ message: "Failed to load activity logs" });
  }
};

// GET /api/tasks/:id/activity
exports.getTaskActivity = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await getAuthorizedProject(idStr(task.project), req.user);

    const { page, limit, skip } = parsePagination(req.query, {
      page: 1,
      limit: 20,
      maxLimit: 50,
    });

    const filter = { task: task._id };

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate("actor", "name email role")
        .populate("project", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(filter),
    ]);

    return res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to load task activity" });
  }
};
