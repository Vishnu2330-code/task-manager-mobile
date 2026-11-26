const Project = require("../models/Project");
const Task = require("../models/Task");
const Notification = require("../models/Notification");
const ActivityLog = require("../models/ActivityLog");

const { getAuthorizedProjectIds } = require("../utils/projectAccess");

// GET /api/dashboard
exports.getDashboardStats = async (req, res) => {
  try {
    const projectIds = await getAuthorizedProjectIds(req.user);
    const now = new Date();

    const taskScope = { project: { $in: projectIds } };

    const [
      projects,
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      assignedTasks,
      overdueTasks,
      unreadNotifications,
      perProjectAgg,
      recentActivity,
      upcomingDeadlines,
      myTasks,
    ] = await Promise.all([
      Project.find({ _id: { $in: projectIds } })
        .select("_id name description members archived updatedAt")
        .sort({ updatedAt: -1 })
        .lean(),
      Task.countDocuments(taskScope),
      Task.countDocuments({ ...taskScope, status: "todo" }),
      Task.countDocuments({ ...taskScope, status: "in_progress" }),
      Task.countDocuments({ ...taskScope, status: "done" }),
      Task.countDocuments({ ...taskScope, assignee: req.user._id }),
      Task.countDocuments({
        ...taskScope,
        status: { $ne: "done" },
        dueDate: { $ne: null, $lt: now },
      }),
      Notification.countDocuments({
        recipient: req.user._id,
        read: false,
      }),
      Task.aggregate([
        { $match: taskScope },
        {
          $group: {
            _id: "$project",
            totalTasks: { $sum: 1 },
            pendingTasks: {
              $sum: { $cond: [{ $eq: ["$status", "todo"] }, 1, 0] },
            },
            inProgressTasks: {
              $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] },
            },
            completedTasks: {
              $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] },
            },
            overdueTasks: {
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
      ]),
      ActivityLog.find({ project: { $in: projectIds } })
        .populate("actor", "name role")
        .populate("project", "name")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Task.find({
        ...taskScope,
        status: { $ne: "done" },
        dueDate: { $ne: null },
      })
        .populate("project", "name")
        .populate("assignee", "name email")
        .sort({ dueDate: 1 })
        .limit(5)
        .lean(),
      Task.find({
        ...taskScope,
        assignee: req.user._id,
      })
        .populate("project", "name")
        .populate("assignee", "name email")
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const aggMap = new Map(
      perProjectAgg.map((row) => [String(row._id), row])
    );

    const projectProgress = projects.map((project) => {
      const stats = aggMap.get(String(project._id));
      const total = stats?.totalTasks || 0;
      const completed = stats?.completedTasks || 0;
      return {
        projectId: project._id,
        name: project.name,
        totalTasks: total,
        pendingTasks: stats?.pendingTasks || 0,
        inProgressTasks: stats?.inProgressTasks || 0,
        completedTasks: completed,
        overdueTasks: stats?.overdueTasks || 0,
        progressPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    });

    return res.json({
      stats: {
        totalProjects: projects.length,
        totalTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
        assignedTasks,
        overdueTasks,
        unreadNotifications,
        completionRate:
          totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      projectProgress,
      recentActivity,
      upcomingDeadlines,
      myTasks,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return res
      .status(500)
      .json({ message: "Failed to load dashboard statistics" });
  }
};
