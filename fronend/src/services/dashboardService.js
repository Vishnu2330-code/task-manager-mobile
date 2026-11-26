export function dashboardService(request) {
  return {
    getDashboard() {
      return request("/dashboard");
    },
  };
}
