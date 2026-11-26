export function commentService(request) {
  return {
    async getComments(taskId) {
      const result = await request(`/tasks/${taskId}/comments`);
      return {
        comments: Array.isArray(result.comments) ? result.comments : [],
        total: Number(result.total ?? 0),
      };
    },

    async addComment(taskId, { content, parentComment = null }) {
      const result = await request(`/tasks/${taskId}/comments`, {
        method: "POST",
        body: { content, parentComment },
      });
      return result.comment ?? result;
    },

    async updateComment(commentId, content) {
      const result = await request(`/comments/${commentId}`, {
        method: "PATCH",
        body: { content },
      });
      return result.comment ?? result;
    },

    deleteComment(commentId) {
      return request(`/comments/${commentId}`, {
        method: "DELETE",
      });
    },
  };
}
