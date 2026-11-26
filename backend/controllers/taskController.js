const Task = require("../models/Task");
const Comment = require("../models/Comment");
const User = require("../models/User");

const {
  isValidObjectId,
  escapeRegex,
  parsePagination,
  sanitizeLabels,
} = require("../utils/validators");
const {
  idStr,
  isProjectMember,
  canManageProject,
  getAuthorizedProject,
  getAuthorizedProjectIds,
} = require("../utils/projectAccess");
const { recordActivity } = require("../utils/activity");
const { createNotifications } = require("../utils/notify");

const VALID_STATUSES = new Set(["todo", "in_progress", "done"]);
const VALID_PRIORITIES = new Set(["low", "med", "high"]);

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

function parseDueDate(value) {
  if (value === null || value === "" || value === undefined) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const err = new Error("Invalid dueDate format (use ISO date YYYY-MM-DD)");
    err.status = 400;
    throw err;
  }
  return date;
}

function buildSort(sortParam) {
  switch (sortParam) {
    case "oldest":
      return { createdAt: 1 };
    case "dueDate":
      return { dueDate: 1, createdAt: -1 };
    case "priority":
      return { priority: 1, createdAt: -1 };
    case "newest":
    default:
      return { createdAt: -1 };
  }
}

async function resolveAssignee(assigneeId, project) {
  if (assigneeId === null || assigneeId === "" || assigneeId === undefined) {
    return null;
  }

  if (!isValidObjectId(String(assigneeId))) {
    const err = new Error("Invalid assignee ID");
    err.status = 400;
    throw err;
  }

  const user = await User.findById(assigneeId).select("_id name email role");
  if (!user) {
    const err = new Error("Assignee user not found");
    err.status = 404;
    throw err;
  }

  if (!isProjectMember(project, user._id)) {
    const err = new Error(
      "Assignee must be a member of this project before assigning tasks"
    );
    err.status = 400;
    throw err;
  }

  return user;
}

// GET /api/projects/:id/tasks
exports.getProjectTasks = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user);
    const { page, limit, skip } = parsePagination(req.query, {
      page: 1,
      limit: 10,
      maxLimit: 50,
    });

    const filter = { project: project._id };

    if (req.query.status) {
      if (!VALID_STATUSES.has(req.query.status)) {
        return res.status(400).json({ message: "Invalid status filter" });
      }
      filter.status = req.query.status;
    }

    if (req.query.priority) {
      if (!VALID_PRIORITIES.has(req.query.priority)) {
        return res.status(400).json({ message: "Invalid priority filter" });
      }
      filter.priority = req.query.priority;
    }

    if (req.query.assignee) {
      if (req.query.assignee === "me") {
        filter.assignee = req.user._id;
      } else if (req.query.assignee === "unassigned") {
        filter.assignee = null;
      } else if (isValidObjectId(String(req.query.assignee))) {
        filter.assignee = req.query.assignee;
      } else {
        return res.status(400).json({ message: "Invalid assignee filter" });
      }
    }

    const search = String(req.query.search || "").trim();
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { labels: regex },
      ];
    }

    const sort = buildSort(req.query.sort);

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate("assignee", "name email role")
        .populate("createdBy", "name email role")
        .populate("project", "name")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Task.countDocuments(filter),
    ]);

    return res.json({
      tasks,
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
      .json({ message: error.message || "Failed to load tasks" });
  }
};

// GET /api/tasks/assigned-to-me
exports.getAssignedToMeTasks = async (req, res) => {
  try {
    const authorizedProjectIds = await getAuthorizedProjectIds(req.user);
    const { page, limit, skip } = parsePagination(req.query, {
      page: 1,
      limit: 10,
      maxLimit: 50,
    });

    const filter = {
      project: { $in: authorizedProjectIds },
      assignee: req.user._id,
    };

    if (req.query.status && VALID_STATUSES.has(req.query.status)) {
      filter.status = req.query.status;
    }

    if (req.query.priority && VALID_PRIORITIES.has(req.query.priority)) {
      filter.priority = req.query.priority;
    }

    const search = String(req.query.search || "").trim();
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { labels: regex },
      ];
    }

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate("assignee", "name email role")
        .populate("createdBy", "name email role")
        .populate("project", "name")
        .sort(buildSort(req.query.sort))
        .skip(skip)
        .limit(limit)
        .lean(),
      Task.countDocuments(filter),
    ]);

    return res.json({
      tasks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Assigned-to-me tasks error:", error);
    return res.status(500).json({ message: "Failed to load assigned tasks" });
  }
};

// POST /api/projects/:id/tasks (ADMIN / MANAGER)
exports.createTask = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user);

    if (!canManageProject(project, req.user)) {
      return res.status(403).json({
        message: "Only authorized admins or project managers can create tasks",
      });
    }

    const {
      title,
      description = "",
      status = "todo",
      priority = "med",
      assignee = null,
      dueDate = null,
      labels = [],
    } = req.body || {};

    const cleanTitle = String(title || "").trim();
    const cleanDescription = String(description || "").trim();

    if (!cleanTitle || cleanTitle.length > 160) {
      return res.status(400).json({
        message: "Task title is required (max 160 characters)",
      });
    }

    if (!VALID_STATUSES.has(status)) {
      return res.status(400).json({ message: "Invalid task status" });
    }

    if (!VALID_PRIORITIES.has(priority)) {
      return res.status(400).json({ message: "Invalid task priority" });
    }

    const parsedDueDate = parseDueDate(dueDate);
    const assignedUser = await resolveAssignee(assignee, project);

    const task = await Task.create({
      title: cleanTitle,
      description: cleanDescription.slice(0, 4000),
      project: project._id,
      status,
      priority,
      assignee: assignedUser ? assignedUser._id : null,
      dueDate: parsedDueDate,
      labels: sanitizeLabels(labels),
      createdBy: req.user._id,
    });

    await recordActivity({
      project: project._id,
      task: task._id,
      actor: req.user._id,
      action: "task_created",
      summary: `${req.user.name} created task "${task.title}"`,
    });

    if (assignedUser) {
      await Promise.all([
        recordActivity({
          project: project._id,
          task: task._id,
          actor: req.user._id,
          action: "task_assigned",
          summary: `${req.user.name} assigned "${task.title}" to ${assignedUser.name}`,
          metadata: { assigneeId: assignedUser._id },
        }),
        createNotifications([
          {
            recipient: assignedUser._id,
            actor: req.user._id,
            type: "task_assigned",
            title: "New Task Assigned",
            message: `${req.user.name} assigned you to "${task.title}" in ${project.name}`,
            project: project._id,
            task: task._id,
          },
        ]),
      ]);
    }

    const populated = await Task.findById(task._id)
      .populate("assignee", "name email role")
      .populate("createdBy", "name email role")
      .populate("project", "name")
      .lean();

    return res.status(201).json({ task: populated });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to create task" });
  }
};

// GET /api/tasks/:id
exports.getTaskById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findById(req.params.id)
      .populate("assignee", "name email role")
      .populate("createdBy", "name email role")
      .populate("project", "name owner members");

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Validate access to the parent project
    await getAuthorizedProject(idStr(task.project), req.user);

    const commentCount = await Comment.countDocuments({ task: task._id });

    return res.json({
      task: {
        ...task.toObject(),
        commentCount,
      },
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to load task" });
  }
};

// PATCH /api/tasks/:id
exports.updateTask = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Always validate access to the parent project
    const project = await getAuthorizedProject(idStr(task.project), req.user);
    const body = req.body || {};

    const isManagerOrAdmin = canManageProject(project, req.user);

    // Members may ONLY update the status of tasks assigned to them
    if (!isManagerOrAdmin) {
      if (idStr(task.assignee) !== idStr(req.user._id)) {
        return res.status(403).json({
          message: "Members can only update tasks assigned to them",
        });
      }

      const providedKeys = Object.keys(body).filter(
        (key) => body[key] !== undefined
      );
      const hasDisallowedFields = providedKeys.some((key) => key !== "status");

      if (hasDisallowedFields || !body.status) {
        return res.status(403).json({
          message: "Members can only update the status of their assigned tasks",
        });
      }
    }

    const previousStatus = task.status;
    const previousAssigneeId = idStr(task.assignee);
    const generalChanges = [];

    if (body.status !== undefined) {
      if (!VALID_STATUSES.has(body.status)) {
        return res.status(400).json({ message: "Invalid task status" });
      }
      task.status = body.status;
    }

    let newAssignedUser = null;
    let assigneeChanged = false;

    if (isManagerOrAdmin) {
      if (body.title !== undefined) {
        const cleanTitle = String(body.title || "").trim();
        if (!cleanTitle || cleanTitle.length > 160) {
          return res.status(400).json({
            message: "Task title is required (max 160 characters)",
          });
        }
        if (cleanTitle !== task.title) {
          task.title = cleanTitle;
          generalChanges.push("title");
        }
      }

      if (body.description !== undefined) {
        const cleanDesc = String(body.description || "").trim().slice(0, 4000);
        if (cleanDesc !== task.description) {
          task.description = cleanDesc;
          generalChanges.push("description");
        }
      }

      if (body.priority !== undefined) {
        if (!VALID_PRIORITIES.has(body.priority)) {
          return res.status(400).json({ message: "Invalid task priority" });
        }
        if (body.priority !== task.priority) {
          task.priority = body.priority;
          generalChanges.push(`priority to ${body.priority}`);
        }
      }

      if (body.dueDate !== undefined) {
        const parsedDate = parseDueDate(body.dueDate);
        task.dueDate = parsedDate;
        generalChanges.push("due date");
      }

      if (body.labels !== undefined) {
        task.labels = sanitizeLabels(body.labels);
        generalChanges.push("labels");
      }

      if (body.assignee !== undefined) {
        newAssignedUser = await resolveAssignee(body.assignee, project);
        const nextAssigneeId = newAssignedUser ? idStr(newAssignedUser._id) : "";
        if (nextAssigneeId !== previousAssigneeId) {
          task.assignee = newAssignedUser ? newAssignedUser._id : null;
          assigneeChanged = true;
        }
      }
    }

    await task.save();

    const notifications = [];

    // Record status change activity + notify relevant stakeholders
    if (task.status !== previousStatus) {
      const fromLabel = STATUS_LABELS[previousStatus] || previousStatus;
      const toLabel = STATUS_LABELS[task.status] || task.status;

      await recordActivity({
        project: project._id,
        task: task._id,
        actor: req.user._id,
        action: "task_status_changed",
        summary: `${req.user.name} changed "${task.title}" status from ${fromLabel} to ${toLabel}`,
        metadata: { from: previousStatus, to: task.status },
      });

      const statusRecipients = [
        task.createdBy,
        project.owner,
        task.assignee,
      ].filter(Boolean);

      for (const recipient of statusRecipients) {
        notifications.push({
          recipient,
          actor: req.user._id,
          type: "task_status_changed",
          title: "Task Status Updated",
          message: `${req.user.name} moved "${task.title}" to ${toLabel}`,
          project: project._id,
          task: task._id,
        });
      }
    }

    // Record assignment / reassignment activity + notify
    if (assigneeChanged) {
      const isReassign = Boolean(previousAssigneeId && newAssignedUser);
      const action = isReassign ? "task_reassigned" : "task_assigned";
      const summary = newAssignedUser
        ? `${req.user.name} ${isReassign ? "reassigned" : "assigned"} "${task.title}" to ${newAssignedUser.name}`
        : `${req.user.name} unassigned "${task.title}"`;

      await recordActivity({
        project: project._id,
        task: task._id,
        actor: req.user._id,
        action,
        summary,
        metadata: {
          previousAssigneeId: previousAssigneeId || null,
          assigneeId: newAssignedUser?._id || null,
        },
      });

      if (newAssignedUser) {
        notifications.push({
          recipient: newAssignedUser._id,
          actor: req.user._id,
          type: isReassign ? "task_reassigned" : "task_assigned",
          title: isReassign ? "Task Reassigned to You" : "Task Assigned to You",
          message: `${req.user.name} assigned you to "${task.title}" in ${project.name}`,
          project: project._id,
          task: task._id,
        });
      }

      if (previousAssigneeId && previousAssigneeId !== idStr(newAssignedUser?._id)) {
        notifications.push({
          recipient: previousAssigneeId,
          actor: req.user._id,
          type: "task_reassigned",
          title: "Task Reassigned",
          message: `"${task.title}" was reassigned by ${req.user.name}`,
          project: project._id,
          task: task._id,
        });
      }
    }

    if (generalChanges.length > 0) {
      await recordActivity({
        project: project._id,
        task: task._id,
        actor: req.user._id,
        action: "task_updated",
        summary: `${req.user.name} updated "${task.title}" (${generalChanges.join(", ")})`,
      });
    }

    if (notifications.length > 0) {
      await createNotifications(notifications);
    }

    const populated = await Task.findById(task._id)
      .populate("assignee", "name email role")
      .populate("createdBy", "name email role")
      .populate("project", "name")
      .lean();

    return res.json({ task: populated });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to update task" });
  }
};

// DELETE /api/tasks/:id (ADMIN / MANAGER)
exports.deleteTask = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const project = await getAuthorizedProject(idStr(task.project), req.user);
    if (!canManageProject(project, req.user)) {
      return res.status(403).json({
        message: "Only authorized admins or project managers can delete tasks",
      });
    }

    await Promise.all([
      Comment.deleteMany({ task: task._id }),
      Task.deleteOne({ _id: task._id }),
    ]);

    await recordActivity({
      project: project._id,
      actor: req.user._id,
      action: "task_deleted",
      summary: `${req.user.name} deleted task "${task.title}"`,
    });

    return res.json({ message: "Task deleted successfully" });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to delete task" });
  }
};
