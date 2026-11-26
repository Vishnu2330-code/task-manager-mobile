const express = require("express");
const router = express.Router();

const authenticate = require("../middleware/authMiddleware");
const { authorize } = authenticate;

const projectController = require("../controllers/projectController");
const taskController = require("../controllers/taskController");
const activityController = require("../controllers/activityController");

router.use(authenticate);

// Projects CRUD
router.get("/", projectController.getProjects);
router.post("/", authorize("admin", "manager"), projectController.createProject);
router.get("/:id", projectController.getProjectById);
router.patch("/:id", projectController.updateProject);
router.delete("/:id", projectController.deleteProject);

// Project Members
router.get("/:id/members", projectController.getProjectMembers);
router.post("/:id/members", projectController.addProjectMember);
router.delete("/:id/members/:userId", projectController.removeProjectMember);

// Project Tasks
router.get("/:id/tasks", taskController.getProjectTasks);
router.post("/:id/tasks", taskController.createTask);

// Project Activity Logs
router.get("/:id/activity", activityController.getProjectActivity);

module.exports = router;
