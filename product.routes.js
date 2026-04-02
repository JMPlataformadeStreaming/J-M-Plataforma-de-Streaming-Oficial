const express = require("express");
const router = express.Router();

const controller = require("../controllers/product.controller");
const auth = require("../middleware/auth.middleware");
const admin = require("../middleware/admin.middleware");
const { uploadProductImage } = require("../middleware/upload.middleware");

// Público / catálogo
router.get("/catalog", controller.getActiveProducts);
router.get("/", controller.getProducts);
router.get("/:id", controller.getProductById);

// Admin
router.post(
  "/",
  auth,
  admin,
  uploadProductImage.single("imagen"),
  controller.createProduct
);

router.put(
  "/:id",
  auth,
  admin,
  uploadProductImage.single("imagen"),
  controller.updateProduct
);

router.patch("/:id/toggle-status", auth, admin, controller.toggleProductStatus);
router.delete("/:id", auth, admin, controller.deleteProduct);

module.exports = router;