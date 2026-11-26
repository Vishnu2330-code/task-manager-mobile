const express = require("express");
const router = express.Router();

const authenticate = require("../middleware/authMiddleware");
const activityController = require("../controllers/activityController");

router.use(authenticate);

router.get("/", activityController.getAllActivity);

module.exports = router;
