const express = require("express");
const router = express.Router();

const controller = require("../controllers/admin.controller");
const auth = require("../middleware/auth.middleware");
const admin = require("../middleware/admin.middleware");

router.get("/stats", auth, admin, controller.getStats);
router.post("/create-renewal", auth, admin, controller.createRenewalForClient);
router.patch("/orders/:id/add-days", auth, admin, controller.addDaysToOrder);

module.exports = router;