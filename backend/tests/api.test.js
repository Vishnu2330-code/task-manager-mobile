process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || "test_jwt_secret_key_for_automated_suite_1234567890";
process.env.ADMIN_INVITE_CODE = "TEST-ADMIN-CODE";
process.env.MANAGER_INVITE_CODE = "TEST-MANAGER-CODE";

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const app = require("../app");
const { createRateLimiter } = require("../middleware/rateLimiter");

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI ||
  "mongodb://127.0.0.1:27017/task_manager_mobile_test";

let server;
let baseUrl;

async function api(path, { method = "GET", body, token } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test.before(async () => {
  await mongoose.connect(TEST_MONGO_URI);
  await mongoose.connection.dropDatabase();

  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

test("Full End-to-End Task Manager API Acceptance & Security Suite", async (t) => {
  let adminAuth;
  let managerAuth;
  let memberAuth;
  let outsiderAuth;
  let projectId;
  let taskId;
  let unassignedTaskId;
  let commentId;
  let replyId;

  await t.test("1. Health endpoint reports connected database", async () => {
    const res = await api("/health");
    assert.equal(res.status, 200);
    assert.equal(res.data.status, "ok");
    assert.equal(res.data.database, "connected");
  });

  await t.test("2. Public signup creates Member and rejects privilege escalation", async () => {
    // Reject unauthorized admin signup without invite code
    const badAdmin = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Fake Admin",
        email: "fakeadmin@example.com",
        password: "StrongPassword123!",
        requestedRole: "admin",
      },
    });
    assert.equal(badAdmin.status, 403);

    // Reject wrong invite code
    const wrongCode = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Fake Manager",
        email: "fakemgr@example.com",
        password: "StrongPassword123!",
        requestedRole: "manager",
        inviteCode: "WRONG-CODE",
      },
    });
    assert.equal(wrongCode.status, 403);

    // Reject weak password
    const weakPw = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Short Pass",
        email: "short@example.com",
        password: "short",
      },
    });
    assert.equal(weakPw.status, 400);

    // Valid Member signup
    const memberRes = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Alice Member",
        email: "alice.member@example.com",
        password: "MemberPassword123!",
      },
    });
    assert.equal(memberRes.status, 201);
    assert.equal(memberRes.data.user.role, "member");
    assert.ok(memberRes.data.accessToken);
    assert.ok(memberRes.data.refreshToken);
    memberAuth = memberRes.data;

    // Duplicate email rejected
    const dupRes = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Alice Duplicate",
        email: "alice.member@example.com",
        password: "MemberPassword123!",
      },
    });
    assert.equal(dupRes.status, 409);

    // Second outsider member for authorization isolation tests
    const outsiderRes = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Eve Outsider",
        email: "eve.outsider@example.com",
        password: "OutsiderPassword123!",
      },
    });
    assert.equal(outsiderRes.status, 201);
    outsiderAuth = outsiderRes.data;
  });

  await t.test("3. Authorized Admin signup & single-use Manager invitation", async () => {
    const adminRes = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Super Admin",
        email: "admin@example.com",
        password: "AdminPassword123!",
        requestedRole: "admin",
        inviteCode: "TEST-ADMIN-CODE",
      },
    });
    assert.equal(adminRes.status, 201);
    assert.equal(adminRes.data.user.role, "admin");
    adminAuth = adminRes.data;

    // Member cannot create invitations
    const forbiddenInvite = await api("/users/invitations", {
      method: "POST",
      token: memberAuth.accessToken,
      body: { role: "manager" },
    });
    assert.equal(forbiddenInvite.status, 403);

    // Admin creates single-use Manager invitation
    const inviteRes = await api("/users/invitations", {
      method: "POST",
      token: adminAuth.accessToken,
      body: { role: "manager", email: "bob.manager@example.com" },
    });
    assert.equal(inviteRes.status, 201);
    assert.ok(inviteRes.data.code);

    // Wrong email cannot use email-restricted invitation
    const wrongEmailRes = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Wrong Email",
        email: "wrong@example.com",
        password: "ManagerPassword123!",
        requestedRole: "manager",
        inviteCode: inviteRes.data.code,
      },
    });
    assert.equal(wrongEmailRes.status, 403);

    // Manager signs up with Admin-issued code
    const mgrRes = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Bob Manager",
        email: "bob.manager@example.com",
        password: "ManagerPassword123!",
        requestedRole: "manager",
        inviteCode: inviteRes.data.code,
      },
    });
    assert.equal(mgrRes.status, 201);
    assert.equal(mgrRes.data.user.role, "manager");
    managerAuth = mgrRes.data;

    // Single-use invitation cannot be reused
    const reuseRes = await api("/auth/signup", {
      method: "POST",
      body: {
        name: "Second Manager",
        email: "bob.manager@example.com",
        password: "ManagerPassword123!",
        requestedRole: "manager",
        inviteCode: inviteRes.data.code,
      },
    });
    assert.equal(reuseRes.status, 403);
  });

  await t.test("4. Token refresh rotation & old refresh token rejection", async () => {
    const oldRefresh = memberAuth.refreshToken;
    const refreshRes = await api("/auth/refresh", {
      method: "POST",
      body: { refreshToken: oldRefresh },
    });
    assert.equal(refreshRes.status, 200);
    assert.notEqual(refreshRes.data.refreshToken, oldRefresh);
    memberAuth = refreshRes.data;

    // Reusing rotated token must fail
    const replayRes = await api("/auth/refresh", {
      method: "POST",
      body: { refreshToken: oldRefresh },
    });
    assert.equal(replayRes.status, 401);

    // /auth/me works with new access token
    const meRes = await api("/auth/me", { token: memberAuth.accessToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.email, "alice.member@example.com");
  });

  await t.test("5. Forgot password & Reset password revokes existing sessions", async () => {
    const forgotRes = await api("/auth/forgot-password", {
      method: "POST",
      body: { email: "eve.outsider@example.com" },
    });
    assert.equal(forgotRes.status, 200);
    assert.ok(forgotRes.data.devResetToken);

    const oldRefresh = outsiderAuth.refreshToken;

    const resetRes = await api("/auth/reset-password", {
      method: "POST",
      body: {
        token: forgotRes.data.devResetToken,
        newPassword: "NewOutsiderPass123!",
      },
    });
    assert.equal(resetRes.status, 200);

    // Old refresh token was revoked
    const oldRefreshCheck = await api("/auth/refresh", {
      method: "POST",
      body: { refreshToken: oldRefresh },
    });
    assert.equal(oldRefreshCheck.status, 401);

    // Login works with new password
    const newLogin = await api("/auth/login", {
      method: "POST",
      body: {
        email: "eve.outsider@example.com",
        password: "NewOutsiderPass123!",
      },
    });
    assert.equal(newLogin.status, 200);
    outsiderAuth = newLogin.data;
  });

  await t.test("6. Project CRUD & Member Management with authorization checks", async () => {
    // Member cannot create projects
    const memberCreate = await api("/projects", {
      method: "POST",
      token: memberAuth.accessToken,
      body: { name: "Unauthorized Project" },
    });
    assert.equal(memberCreate.status, 403);

    // Manager creates project
    const createRes = await api("/projects", {
      method: "POST",
      token: managerAuth.accessToken,
      body: {
        name: "Mobile App Launch",
        description: "End-to-end Android task manager rollout",
      },
    });
    assert.equal(createRes.status, 201);
    projectId = createRes.data.project._id;

    // Outsider cannot view project
    const outsiderGet = await api(`/projects/${projectId}`, {
      token: outsiderAuth.accessToken,
    });
    assert.equal(outsiderGet.status, 403);

    // Manager updates project
    const patchRes = await api(`/projects/${projectId}`, {
      method: "PATCH",
      token: managerAuth.accessToken,
      body: { description: "Updated rollout plan" },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.project.description, "Updated rollout plan");

    // Manager searches users to add Alice without raw ObjectId guesswork
    const usersSearch = await api("/users?search=alice", {
      token: managerAuth.accessToken,
    });
    assert.equal(usersSearch.status, 200);
    assert.equal(usersSearch.data.users.length, 1);

    // Manager adds Alice to project
    const addMemberRes = await api(`/projects/${projectId}/members`, {
      method: "POST",
      token: managerAuth.accessToken,
      body: { userId: memberAuth.user._id },
    });
    assert.equal(addMemberRes.status, 201);

    // Cannot remove project owner
    const removeOwnerRes = await api(
      `/projects/${projectId}/members/${managerAuth.user._id}`,
      {
        method: "DELETE",
        token: managerAuth.accessToken,
      }
    );
    assert.equal(removeOwnerRes.status, 400);

    // Member can now view project and search projects
    const memberProjects = await api("/projects?search=Launch", {
      token: memberAuth.accessToken,
    });
    assert.equal(memberProjects.status, 200);
    assert.equal(memberProjects.data.projects.length, 1);
  });

  await t.test("7. Task CRUD, assignment validation, pagination, filtering & sorting", async () => {
    // Reject assigning non-member (Eve)
    const badAssign = await api(`/projects/${projectId}/tasks`, {
      method: "POST",
      token: managerAuth.accessToken,
      body: {
        title: "Invalid Assignee Task",
        assignee: outsiderAuth.user._id,
      },
    });
    assert.equal(badAssign.status, 400);

    // Create assigned overdue task
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const t1 = await api(`/projects/${projectId}/tasks`, {
      method: "POST",
      token: managerAuth.accessToken,
      body: {
        title: "Build Login Screen",
        description: "Implement role-based mobile login",
        priority: "high",
        status: "todo",
        assignee: memberAuth.user._id,
        dueDate: yesterday,
        labels: ["mobile", "auth"],
      },
    });
    assert.equal(t1.status, 201);
    taskId = t1.data.task._id;
    assert.deepEqual(t1.data.task.labels, ["mobile", "auth"]);

    // Create two more tasks to test pagination & filtering
    const t2 = await api(`/projects/${projectId}/tasks`, {
      method: "POST",
      token: managerAuth.accessToken,
      body: {
        title: "Write API Docs",
        priority: "low",
        status: "todo",
      },
    });
    assert.equal(t2.status, 201);
    unassignedTaskId = t2.data.task._id;

    const t3 = await api(`/projects/${projectId}/tasks`, {
      method: "POST",
      token: managerAuth.accessToken,
      body: {
        title: "Configure EAS Build",
        priority: "med",
        status: "done",
        assignee: memberAuth.user._id,
      },
    });
    assert.equal(t3.status, 201);

    // Pagination test (limit=2)
    const page1 = await api(`/projects/${projectId}/tasks?page=1&limit=2`, {
      token: managerAuth.accessToken,
    });
    assert.equal(page1.status, 200);
    assert.equal(page1.data.tasks.length, 2);
    assert.equal(page1.data.pagination.total, 3);
    assert.equal(page1.data.pagination.pages, 2);

    const page2 = await api(`/projects/${projectId}/tasks?page=2&limit=2`, {
      token: managerAuth.accessToken,
    });
    assert.equal(page2.status, 200);
    assert.equal(page2.data.tasks.length, 1);

    // Filter + Search test
    const filtered = await api(
      `/projects/${projectId}/tasks?priority=high&search=Login`,
      { token: memberAuth.accessToken }
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.tasks.length, 1);
    assert.equal(filtered.data.tasks[0]._id, taskId);

    // Assigned-to-me test
    const myTasks = await api("/tasks/assigned-to-me", {
      token: memberAuth.accessToken,
    });
    assert.equal(myTasks.status, 200);
    assert.equal(myTasks.data.tasks.length, 2);
  });

  await t.test("8. Strict role permissions on task updates", async () => {
    // Member cannot update title of assigned task
    const editTitle = await api(`/tasks/${taskId}`, {
      method: "PATCH",
      token: memberAuth.accessToken,
      body: { title: "Hacked Title", status: "in_progress" },
    });
    assert.equal(editTitle.status, 403);

    // Member cannot update unassigned task
    const editUnassigned = await api(`/tasks/${unassignedTaskId}`, {
      method: "PATCH",
      token: memberAuth.accessToken,
      body: { status: "in_progress" },
    });
    assert.equal(editUnassigned.status, 403);

    // Outsider cannot view or update task
    const outsiderTask = await api(`/tasks/${taskId}`, {
      token: outsiderAuth.accessToken,
    });
    assert.equal(outsiderTask.status, 403);

    // Member CAN update status of assigned task
    const updateStatus = await api(`/tasks/${taskId}`, {
      method: "PATCH",
      token: memberAuth.accessToken,
      body: { status: "in_progress" },
    });
    assert.equal(updateStatus.status, 200);
    assert.equal(updateStatus.data.task.status, "in_progress");

    // Member cannot delete task
    const memberDelete = await api(`/tasks/${taskId}`, {
      method: "DELETE",
      token: memberAuth.accessToken,
    });
    assert.equal(memberDelete.status, 403);
  });

  await t.test("9. Comments with one-level threaded replies and ownership checks", async () => {
    const c1 = await api(`/tasks/${taskId}/comments`, {
      method: "POST",
      token: memberAuth.accessToken,
      body: { content: "Started working on the login screen." },
    });
    assert.equal(c1.status, 201);
    commentId = c1.data.comment._id;

    // Manager replies
    const r1 = await api(`/tasks/${taskId}/comments`, {
      method: "POST",
      token: managerAuth.accessToken,
      body: {
        content: "Great! Please also add Forgot Password link.",
        parentComment: commentId,
      },
    });
    assert.equal(r1.status, 201);
    replyId = r1.data.comment._id;

    // Reject 2nd-level nested reply
    const nestedReply = await api(`/tasks/${taskId}/comments`, {
      method: "POST",
      token: memberAuth.accessToken,
      body: {
        content: "Nested too deep",
        parentComment: replyId,
      },
    });
    assert.equal(nestedReply.status, 400);

    // Member edits own comment
    const edited = await api(`/comments/${commentId}`, {
      method: "PATCH",
      token: memberAuth.accessToken,
      body: { content: "Started working on login + forgot password screen." },
    });
    assert.equal(edited.status, 200);
    assert.ok(edited.data.comment.editedAt);

    // Member cannot edit or delete Manager's reply
    const badEdit = await api(`/comments/${replyId}`, {
      method: "PATCH",
      token: memberAuth.accessToken,
      body: { content: "Tampered" },
    });
    assert.equal(badEdit.status, 403);

    const badDelete = await api(`/comments/${replyId}`, {
      method: "DELETE",
      token: memberAuth.accessToken,
    });
    assert.equal(badDelete.status, 403);

    // Get threaded comments
    const list = await api(`/tasks/${taskId}/comments`, {
      token: memberAuth.accessToken,
    });
    assert.equal(list.status, 200);
    assert.equal(list.data.comments.length, 1);
    assert.equal(list.data.comments[0].replies.length, 1);
  });

  await t.test("10. Activity logs & server-side pagination", async () => {
    const logsPage1 = await api(`/projects/${projectId}/activity?page=1&limit=3`, {
      token: managerAuth.accessToken,
    });
    assert.equal(logsPage1.status, 200);
    assert.equal(logsPage1.data.logs.length, 3);
    assert.ok(logsPage1.data.pagination.total >= 6);
    assert.ok(logsPage1.data.pagination.pages >= 2);

    // Outsider cannot read project activity
    const outsiderLogs = await api(`/projects/${projectId}/activity`, {
      token: outsiderAuth.accessToken,
    });
    assert.equal(outsiderLogs.status, 403);
  });

  await t.test("11. Notifications recipient isolation, unread count & read actions", async () => {
    const memberNotifs = await api("/notifications", {
      token: memberAuth.accessToken,
    });
    assert.equal(memberNotifs.status, 200);
    assert.ok(memberNotifs.data.notifications.length >= 2);
    assert.ok(memberNotifs.data.unreadCount >= 2);

    const firstNotifId = memberNotifs.data.notifications[0]._id;

    // Manager cannot mark Member's notification as read
    const crossRead = await api(`/notifications/${firstNotifId}/read`, {
      method: "PATCH",
      token: managerAuth.accessToken,
    });
    assert.equal(crossRead.status, 404);

    // Member marks one notification as read
    const markOne = await api(`/notifications/${firstNotifId}/read`, {
      method: "PATCH",
      token: memberAuth.accessToken,
    });
    assert.equal(markOne.status, 200);
    assert.equal(markOne.data.notification.read, true);

    // Member marks all as read
    const markAll = await api("/notifications/read-all", {
      method: "PATCH",
      token: memberAuth.accessToken,
    });
    assert.equal(markAll.status, 200);
    assert.equal(markAll.data.unreadCount, 0);
  });

  await t.test("12. Dashboard real statistics match database state", async () => {
    const dash = await api("/dashboard", { token: memberAuth.accessToken });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.stats.totalProjects, 1);
    assert.equal(dash.data.stats.totalTasks, 3);
    assert.equal(dash.data.stats.pendingTasks, 1);
    assert.equal(dash.data.stats.inProgressTasks, 1);
    assert.equal(dash.data.stats.completedTasks, 1);
    assert.equal(dash.data.stats.assignedTasks, 2);
    assert.equal(dash.data.stats.overdueTasks, 1);
    assert.equal(dash.data.projectProgress.length, 1);
    assert.equal(dash.data.projectProgress[0].progressPercent, 33);

    // Outsider sees zero projects and zero tasks
    const outsiderDash = await api("/dashboard", {
      token: outsiderAuth.accessToken,
    });
    assert.equal(outsiderDash.status, 200);
    assert.equal(outsiderDash.data.stats.totalProjects, 0);
    assert.equal(outsiderDash.data.stats.totalTasks, 0);
  });

  await t.test("13. Logout revokes refresh token & re-login succeeds", async () => {
    const logoutRes = await api("/auth/logout", {
      method: "POST",
      body: { refreshToken: memberAuth.refreshToken },
    });
    assert.equal(logoutRes.status, 200);

    const refreshAfterLogout = await api("/auth/refresh", {
      method: "POST",
      body: { refreshToken: memberAuth.refreshToken },
    });
    assert.equal(refreshAfterLogout.status, 401);

    const relogin = await api("/auth/login", {
      method: "POST",
      body: {
        email: "alice.member@example.com",
        password: "MemberPassword123!",
      },
    });
    assert.equal(relogin.status, 200);
    assert.equal(relogin.data.user.role, "member");
  });

  await t.test("14. Rate limiter middleware enforces 429 threshold", async () => {
    const prev = process.env.DISABLE_RATE_LIMIT;
    delete process.env.DISABLE_RATE_LIMIT;
    try {
      const limiter = createRateLimiter({ windowMs: 10000, max: 2, keyPrefix: "unit" });
      let statusCode = 200;
      let nextCalls = 0;
      const req = { ip: "127.0.0.1", headers: {} };
      const res = {
        setHeader() {},
        status(code) {
          statusCode = code;
          return {
            json() {},
          };
        },
      };

      limiter(req, res, () => { nextCalls += 1; });
      limiter(req, res, () => { nextCalls += 1; });
      limiter(req, res, () => { nextCalls += 1; });

      assert.equal(nextCalls, 2);
      assert.equal(statusCode, 429);
    } finally {
      process.env.DISABLE_RATE_LIMIT = prev;
    }
  });
});
