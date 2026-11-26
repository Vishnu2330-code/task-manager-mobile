export function notificationService(request) {
  return {
    async getNotifications({ page = 1, limit = 20, unreadOnly = false } = {}) {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (unreadOnly) params.append("unreadOnly", "true");

      const result = await request(`/notifications?${params.toString()}`);
      const meta = result.pagination ?? {};
      return {
        notifications: Array.isArray(result.notifications)
          ? result.notifications
          : [],
        unreadCount: Number(result.unreadCount ?? 0),
        page: Number(meta.page ?? page),
        pages: Number(meta.pages ?? 1),
        total: Number(meta.total ?? 0),
      };
    },

    async getUnreadCount() {
      const result = await request("/notifications/unread-count");
      return Number(result.unreadCount ?? 0);
    },

    markAsRead(id) {
      return request(`/notifications/${id}/read`, { method: "PATCH" });
    },

    markAllAsRead() {
      return request("/notifications/read-all", { method: "PATCH" });
    },
  };
}
