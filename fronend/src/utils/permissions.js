export const getId = (value) => {
  if (value == null) return "";
  if (typeof value === "object") {
    return String(value._id ?? value.id ?? "");
  }
  return String(value);
};

export const isAdmin = (user) => user?.role === "admin";

export const canManageProjects = (user) => {
  return ["admin", "manager"].includes(user?.role);
};

export const canEditProject = (user, project) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role !== "manager") return false;
  if (!project) return true;
  const uid = getId(user);
  if (getId(project.owner) === uid) return true;
  return (project.members || []).some((m) => getId(m) === uid);
};

export const canDeleteProject = (user, project) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (!project) return false;
  return user.role === "manager" && getId(project.owner) === getId(user);
};

export const canManageTasks = (user) => {
  return ["admin", "manager"].includes(user?.role);
};

export const canUpdateTaskStatus = (user, task) => {
  if (canManageTasks(user)) return true;

  return (
    user?.role === "member" &&
    Boolean(getId(user)) &&
    getId(task?.assignee) === getId(user)
  );
};
