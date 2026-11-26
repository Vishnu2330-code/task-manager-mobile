function buildTaskQuery(options = {}) {
  const {
    page = 1,
    limit = 10,
    status = "",
    priority = "",
    search = "",
    sort = "newest",
    assignee = "",
  } = options;

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.append("status", status);
  if (priority) params.append("priority", priority);
  if (search && search.trim()) params.append("search", search.trim());
  if (sort) params.append("sort", sort);
  if (assignee) params.append("assignee", assignee);

  return params.toString();
}

function normalizeTaskList(result, fallbackPage) {
  const tasks = Array.isArray(result)
    ? result
    : result.tasks ?? result.data;

  if (!Array.isArray(tasks)) {
    throw new Error("Unexpected tasks API response");
  }

  const meta = result.pagination ?? {};

  return {
    tasks,
    page: Number(meta.page ?? fallbackPage),
    pages: Number(meta.pages ?? result.totalPages ?? 1),
    total: Number(meta.total ?? result.total ?? tasks.length),
  };
}

export function taskService(request) {
  return {
    async getTasks(projectId, options = {}) {
      const qs = buildTaskQuery(options);
      const result = await request(`/projects/${projectId}/tasks?${qs}`);
      return normalizeTaskList(result, options.page || 1);
    },

    async getAssignedToMe(options = {}) {
      const qs = buildTaskQuery(options);
      const result = await request(`/tasks/assigned-to-me?${qs}`);
      return normalizeTaskList(result, options.page || 1);
    },

    async getTask(taskId) {
      const result = await request(`/tasks/${taskId}`);
      return result.task ?? result;
    },

    async createTask(projectId, data) {
      const result = await request(`/projects/${projectId}/tasks`, {
        method: "POST",
        body: data,
      });
      return result.task ?? result;
    },

    async updateTask(taskId, data) {
      const result = await request(`/tasks/${taskId}`, {
        method: "PATCH",
        body: data,
      });
      return result.task ?? result;
    },

    deleteTask(taskId) {
      return request(`/tasks/${taskId}`, {
        method: "DELETE",
      });
    },
  };
}
