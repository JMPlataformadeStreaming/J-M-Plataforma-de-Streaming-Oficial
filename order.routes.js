const express = require("express");
const router = express.Router();

const controller = require("../controllers/order.controller");
const auth = require("../middleware/auth.middleware");
const admin = require("../middleware/admin.middleware");
const { uploadPaymentProof } = require("../middleware/upload.middleware");

router.post("/", auth, controller.createOrder);
router.get("/my-orders", auth, controller.getMyOrders);

router.post(
  "/:id/upload-payment",
  auth,
  uploadPaymentProof.single("comprobante"),
  controller.uploadPaymentProof
);

router.get("/", auth, admin, controller.getAllOrders);
router.put("/:id", auth, admin, controller.updateOrderStatus);

module.exports = router;