export function projectService(request) {
  return {
    async getProjects(search = "", view = "all") {
      const params = new URLSearchParams();
      if (search && search.trim()) params.append("search", search.trim());
      if (view && view !== "all") params.append("view", view);
      const qs = params.toString() ? `?${params.toString()}` : "";

      const result = await request(`/projects${qs}`);
      const projects = Array.isArray(result)
        ? result
        : result.projects ?? result.data;

      if (!Array.isArray(projects)) {
        throw new Error("Unexpected projects API response");
      }

      return projects;
    },

    async getProject(projectId) {
      const result = await request(`/projects/${projectId}`);
      return result.project ?? result;
    },

    async createProject(data) {
      const result = await request("/projects", {
        method: "POST",
        body: data,
      });
      return result.project ?? result;
    },

    async updateProject(projectId, data) {
      const result = await request(`/projects/${projectId}`, {
        method: "PATCH",
        body: data,
      });
      return result.project ?? result;
    },

    deleteProject(projectId) {
      return request(`/projects/${projectId}`, {
        method: "DELETE",
      });
    },

    async getMembers(projectId) {
      const result = await request(`/projects/${projectId}/members`);
      return {
        owner: result.owner || null,
        members: Array.isArray(result.members) ? result.members : [],
      };
    },

    addMember(projectId, payload) {
      return request(`/projects/${projectId}/members`, {
        method: "POST",
        body: payload,
      });
    },

    removeMember(projectId, userId) {
      return request(`/projects/${projectId}/members/${userId}`, {
        method: "DELETE",
      });
    },
  };
}
