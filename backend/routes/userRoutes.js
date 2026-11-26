const express = require("express");
const router = express.Router();

const authenticate = require("../middleware/authMiddleware");
const { authorize } = authenticate;
const userController = require("../controllers/userController");

router.use(authenticate);

router.get("/", authorize("admin", "manager"), userController.listUsers);
router.get("/invitations", authorize("admin"), userController.listInvitations);
router.post("/invitations", authorize("admin"), userController.createInvitation);
router.patch("/:id/role", authorize("admin"), userController.updateUserRole);

module.exports = router;
