const Project = require("../models/Project");
const { isValidObjectId } = require("./validators");

function idStr(value) {
  if (!value) return "";
  if (typeof value === "object" && value._id) {
    return String(value._id);
  }
  return String(value);
}

function isProjectOwner(project, user) {
  return idStr(project.owner) === idStr(user._id);
}

function isProjectMember(project, userId) {
  const target = idStr(userId);
  if (!target) return false;
  if (idStr(project.owner) === target) return true;
  return (project.members || []).some((member) => idStr(member) === target);
}

function canAccessProject(project, user) {
  if (!project || !user) return false;
  if (user.role === "admin") return true;
  return isProjectMember(project, user._id);
}

function canManageProject(project, user) {
  if (!project || !user) return false;
  if (user.role === "admin") return true;
  if (user.role === "manager" && isProjectMember(project, user._id)) {
    return true;
  }
  return false;
}

function canDeleteProject(project, user) {
  if (!project || !user) return false;
  if (user.role === "admin") return true;
  return user.role === "manager" && isProjectOwner(project, user);
}

async function getAuthorizedProject(projectId, user, { populate = false } = {}) {
  if (!isValidObjectId(String(projectId || ""))) {
    const error = new Error("Invalid project ID");
    error.status = 400;
    throw error;
  }

  let query = Project.findById(projectId);
  if (populate) {
    query = query
      .populate("owner", "name email role")
      .populate("members", "name email role");
  }

  const project = await query;

  if (!project) {
    const error = new Error("Project not found");
    error.status = 404;
    throw error;
  }

  if (!canAccessProject(project, user)) {
    const error = new Error("You do not have access to this project");
    error.status = 403;
    throw error;
  }

  return project;
}

async function getAuthorizedProjectIds(user) {
  if (user.role === "admin") {
    const projects = await Project.find({}).select("_id").lean();
    return projects.map((p) => p._id);
  }

  const projects = await Project.find({
    $or: [{ owner: user._id }, { members: user._id }],
  })
    .select("_id")
    .lean();

  return projects.map((p) => p._id);
}

module.exports = {
  idStr,
  isProjectOwner,
  isProjectMember,
  canAccessProject,
  canManageProject,
  canDeleteProject,
  getAuthorizedProject,
  getAuthorizedProjectIds,
};
