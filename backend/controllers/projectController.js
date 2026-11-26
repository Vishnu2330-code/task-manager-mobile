const Project = require("../models/Project");
const Task = require("../models/Task");
const Comment = require("../models/Comment");
const ActivityLog = require("../models/ActivityLog");
const Notification = require("../models/Notification");
const User = require("../models/User");

const {
  isValidObjectId,
  normalizeEmail,
  escapeRegex,
} = require("../utils/validators");
const {
  idStr,
  isProjectOwner,
  isProjectMember,
  canManageProject,
  canDeleteProject,
  getAuthorizedProject,
} = require("../utils/projectAccess");
const { recordActivity } = require("../utils/activity");
const { createNotification } = require("../utils/notify");

async function buildTaskSummaries(projectIds) {
  if (!projectIds.length) return new Map();

  const now = new Date();
  const rows = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: "$project",
        total: { $sum: 1 },
        todo: {
          $sum: { $cond: [{ $eq: ["$status", "todo"] }, 1, 0] },
        },
        in_progress: {
          $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] },
        },
        done: {
          $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] },
        },
        overdue: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ["$status", "done"] },
                  { $ne: ["$dueDate", null] },
                  { $lt: ["$dueDate", now] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const map = new Map();
  for (const row of rows) {
    map.set(String(row._id), {
      total: row.total,
      todo: row.todo,
      in_progress: row.in_progress,
      done: row.done,
      overdue: row.overdue,
      progressPercent:
        row.total > 0 ? Math.round((row.done / row.total) * 100) : 0,
    });
  }
  return map;
}

function emptySummary() {
  return {
    total: 0,
    todo: 0,
    in_progress: 0,
    done: 0,
    overdue: 0,
    progressPercent: 0,
  };
}

// GET /api/projects
exports.getProjects = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const view = String(req.query.view || "all").trim().toLowerCase();

    const conditions = [];

    if (req.user.role !== "admin") {
      conditions.push({
        $or: [{ owner: req.user._id }, { members: req.user._id }],
      });
    }

    if (view === "mine") {
      conditions.push({ owner: req.user._id, archived: { $ne: true } });
    } else if (view === "archived") {
      conditions.push({ archived: true });
    } else if (view === "active") {
      conditions.push({ archived: { $ne: true } });
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      conditions.push({ $or: [{ name: regex }, { description: regex }] });
    }

    const filter =
      conditions.length === 0
        ? {}
        : conditions.length === 1
        ? conditions[0]
        : { $and: conditions };

    const projects = await Project.find(filter)
      .populate("owner", "name email role")
      .populate("members", "name email role")
      .sort({ updatedAt: -1 })
      .lean();

    const summaries = await buildTaskSummaries(projects.map((p) => p._id));

    const enriched = projects.map((project) => ({
      ...project,
      taskSummary: summaries.get(String(project._id)) || emptySummary(),
    }));

    return res.json({ projects: enriched });
  } catch (error) {
    console.error("Get projects error:", error);
    return res.status(500).json({ message: "Failed to load projects" });
  }
};

// POST /api/projects (ADMIN / MANAGER)
exports.createProject = async (req, res) => {
  try {
    const { name, description = "" } = req.body || {};
    const cleanName = String(name || "").trim();
    const cleanDescription = String(description || "").trim();

    if (!cleanName || cleanName.length > 120) {
      return res.status(400).json({
        message: "Project name is required (max 120 characters)",
      });
    }

    if (cleanDescription.length > 2000) {
      return res.status(400).json({
        message: "Description cannot exceed 2000 characters",
      });
    }

    const project = await Project.create({
      name: cleanName,
      description: cleanDescription,
      owner: req.user._id,
      members: [req.user._id],
    });

    await recordActivity({
      project: project._id,
      actor: req.user._id,
      action: "project_created",
      summary: `${req.user.name} created project "${project.name}"`,
    });

    const populated = await Project.findById(project._id)
      .populate("owner", "name email role")
      .populate("members", "name email role")
      .lean();

    return res.status(201).json({
      project: {
        ...populated,
        taskSummary: emptySummary(),
      },
    });
  } catch (error) {
    console.error("Create project error:", error);
    return res.status(500).json({ message: "Failed to create project" });
  }
};

// GET /api/projects/:id
exports.getProjectById = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user, {
      populate: true,
    });
    const summaries = await buildTaskSummaries([project._id]);

    return res.json({
      project: {
        ...project.toObject(),
        taskSummary: summaries.get(String(project._id)) || emptySummary(),
      },
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to load project" });
  }
};

// PATCH /api/projects/:id
exports.updateProject = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user);

    if (!canManageProject(project, req.user)) {
      return res.status(403).json({
        message: "Only authorized admins or project managers can edit this project",
      });
    }

    const { name, description, archived } = req.body || {};
    const changes = [];

    if (typeof archived === "boolean" && archived !== Boolean(project.archived)) {
      project.archived = archived;
      changes.push(archived ? "status to archived" : "status to active");
    }

    if (name !== undefined) {
      const cleanName = String(name || "").trim();
      if (!cleanName || cleanName.length > 120) {
        return res.status(400).json({
          message: "Project name is required (max 120 characters)",
        });
      }
      if (cleanName !== project.name) {
        changes.push(`name to "${cleanName}"`);
        project.name = cleanName;
      }
    }

    if (description !== undefined) {
      const cleanDescription = String(description || "").trim();
      if (cleanDescription.length > 2000) {
        return res.status(400).json({
          message: "Description cannot exceed 2000 characters",
        });
      }
      if (cleanDescription !== project.description) {
        changes.push("description");
        project.description = cleanDescription;
      }
    }

    await project.save();

    if (changes.length > 0) {
      await recordActivity({
        project: project._id,
        actor: req.user._id,
        action: "project_updated",
        summary: `${req.user.name} updated project ${changes.join(" and ")}`,
      });
    }

    const populated = await Project.findById(project._id)
      .populate("owner", "name email role")
      .populate("members", "name email role")
      .lean();

    const summaries = await buildTaskSummaries([project._id]);

    return res.json({
      project: {
        ...populated,
        taskSummary: summaries.get(String(project._id)) || emptySummary(),
      },
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to update project" });
  }
};

// DELETE /api/projects/:id
exports.deleteProject = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user);

    if (!canDeleteProject(project, req.user)) {
      return res.status(403).json({
        message: "Only an admin or the project owner can delete this project",
      });
    }

    await Promise.all([
      Comment.deleteMany({ project: project._id }),
      Task.deleteMany({ project: project._id }),
      ActivityLog.deleteMany({ project: project._id }),
      Notification.deleteMany({ project: project._id }),
      Project.deleteOne({ _id: project._id }),
    ]);

    return res.json({ message: "Project deleted successfully" });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to delete project" });
  }
};

// GET /api/projects/:id/members
exports.getProjectMembers = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user, {
      populate: true,
    });

    const memberMap = new Map();
    if (project.owner) {
      memberMap.set(idStr(project.owner), {
        ...project.owner.toObject(),
        isOwner: true,
      });
    }

    for (const member of project.members || []) {
      const id = idStr(member);
      if (!memberMap.has(id)) {
        memberMap.set(id, {
          ...member.toObject(),
          isOwner: false,
        });
      }
    }

    return res.json({
      owner: project.owner,
      members: Array.from(memberMap.values()),
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to load project members" });
  }
};

// POST /api/projects/:id/members
exports.addProjectMember = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user);

    if (!canManageProject(project, req.user)) {
      return res.status(403).json({
        message: "Only authorized admins or project managers can add members",
      });
    }

    const { userId, email } = req.body || {};
    let targetUser = null;

    if (userId) {
      if (!isValidObjectId(String(userId))) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      targetUser = await User.findById(userId).select("_id name email role");
    } else if (email) {
      targetUser = await User.findOne({
        email: normalizeEmail(email),
      }).select("_id name email role");
    } else {
      return res.status(400).json({
        message: "Provide a userId or email to add a member",
      });
    }

    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    if (isProjectMember(project, targetUser._id)) {
      return res.status(409).json({
        message: "User is already a member of this project",
      });
    }

    project.members.push(targetUser._id);
    await project.save();

    await Promise.all([
      recordActivity({
        project: project._id,
        actor: req.user._id,
        action: "member_added",
        summary: `${req.user.name} added ${targetUser.name} to "${project.name}"`,
        metadata: { memberId: targetUser._id, memberName: targetUser.name },
      }),
      createNotification({
        recipient: targetUser._id,
        actor: req.user._id,
        type: "project_member_added",
        title: "Added to Project",
        message: `${req.user.name} added you to project "${project.name}"`,
        project: project._id,
      }),
    ]);

    const updated = await Project.findById(project._id)
      .populate("owner", "name email role")
      .populate("members", "name email role")
      .lean();

    return res.status(201).json({
      message: "Member added successfully",
      member: targetUser,
      members: updated.members,
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to add project member" });
  }
};

// DELETE /api/projects/:id/members/:userId
exports.removeProjectMember = async (req, res) => {
  try {
    const project = await getAuthorizedProject(req.params.id, req.user);

    if (!canManageProject(project, req.user)) {
      return res.status(403).json({
        message: "Only authorized admins or project managers can remove members",
      });
    }

    const { userId } = req.params;
    if (!isValidObjectId(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (isProjectOwner(project, { _id: userId })) {
      return res.status(400).json({
        message: "Cannot remove the project owner",
      });
    }

    const wasMember = (project.members || []).some((m) => idStr(m) === userId);
    if (!wasMember) {
      return res.status(404).json({
        message: "User is not a member of this project",
      });
    }

    const removedUser = await User.findById(userId).select("name email");

    project.members = project.members.filter((m) => idStr(m) !== userId);
    await project.save();

    // Unassign open tasks in this project previously assigned to the removed member
    await Task.updateMany(
      { project: project._id, assignee: userId, status: { $ne: "done" } },
      { $set: { assignee: null } }
    );

    await recordActivity({
      project: project._id,
      actor: req.user._id,
      action: "member_removed",
      summary: `${req.user.name} removed ${removedUser?.name || "a member"} from "${project.name}"`,
      metadata: { memberId: userId },
    });

    return res.json({ message: "Member removed successfully" });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Failed to remove member" });
  }
};
