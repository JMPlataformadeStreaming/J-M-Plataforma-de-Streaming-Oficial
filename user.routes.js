const express = require("express");
const router = express.Router();
const controller = require("../controllers/user.controller");
const auth = require("../middleware/auth.middleware");
const admin = require("../middleware/admin.middleware");

router.get("/", auth, admin, controller.getUsers);
router.put("/:id", auth, admin, controller.updateUserStatus);

module.exports = router;