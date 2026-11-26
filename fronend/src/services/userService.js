export function userService(request) {
  return {
    async listUsers({ search = "", role = "", page = 1, limit = 30 } = {}) {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) params.append("search", search.trim());
      if (role) params.append("role", role);
      const result = await request(`/users?${params.toString()}`);
      return {
        users: Array.isArray(result.users) ? result.users : [],
        pagination: result.pagination ?? { page: 1, pages: 1, total: 0 },
      };
    },

    updateUserRole(userId, role) {
      return request(`/users/${userId}/role`, {
        method: "PATCH",
        body: { role },
      });
    },

    async listInvitations() {
      const result = await request("/users/invitations");
      return Array.isArray(result.invitations) ? result.invitations : [];
    },

    createInvitation({ role = "manager", email = "", expiresInHours = 72 }) {
      return request("/users/invitations", {
        method: "POST",
        body: { role, email, expiresInHours },
      });
    },
  };
}
