const express = require("express");
const router = express.Router();

const authenticate = require("../middleware/authMiddleware");
const commentController = require("../controllers/commentController");

router.use(authenticate);

router.patch("/:id", commentController.updateComment);
router.delete("/:id", commentController.deleteComment);

module.exports = router;
