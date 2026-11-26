export function activityService(request) {
  return {
    async getProjectActivity(projectId, { page = 1, limit = 20 } = {}) {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      const result = await request(
        `/projects/${projectId}/activity?${params.toString()}`
      );
      const meta = result.pagination ?? {};
      return {
        logs: Array.isArray(result.logs) ? result.logs : [],
        page: Number(meta.page ?? page),
        pages: Number(meta.pages ?? 1),
        total: Number(meta.total ?? 0),
      };
    },

    async getTaskActivity(taskId, { page = 1, limit = 15 } = {}) {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      const result = await request(
        `/tasks/${taskId}/activity?${params.toString()}`
      );
      const meta = result.pagination ?? {};
      return {
        logs: Array.isArray(result.logs) ? result.logs : [],
        page: Number(meta.page ?? page),
        pages: Number(meta.pages ?? 1),
        total: Number(meta.total ?? 0),
      };
    },

    async getAllActivity({ page = 1, limit = 20 } = {}) {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      const result = await request(`/activity?${params.toString()}`);
      const meta = result.pagination ?? {};
      return {
        logs: Array.isArray(result.logs) ? result.logs : [],
        page: Number(meta.page ?? page),
        pages: Number(meta.pages ?? 1),
        total: Number(meta.total ?? 0),
      };
    },
  };
}
