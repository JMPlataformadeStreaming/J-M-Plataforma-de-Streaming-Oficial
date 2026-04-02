const multer = require("multer");
const path = require("path");
const fs = require("fs");

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const productsDir = path.join(__dirname, "..", "uploads", "products");
const paymentsDir = path.join(__dirname, "..", "uploads", "payments");

ensureDir(productsDir);
ensureDir(paymentsDir);

const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];
const allowedMimeTypes = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf"
];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isValidExtension = allowedExtensions.includes(ext);
  const isValidMime = allowedMimeTypes.includes(file.mimetype);

  if (isValidExtension && isValidMime) {
    return cb(null, true);
  }

  return cb(new Error("Archivo no permitido. Solo JPG, JPEG, PNG, WEBP o PDF"));
};

const productStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, productsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `product-${Date.now()}${ext}`);
  }
});

const paymentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, paymentsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `payment-${Date.now()}${ext}`);
  }
});

const uploadProductImage = multer({
  storage: productStorage,
  limits: {
    fileSize: Number(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024
  },
  fileFilter
});

const uploadPaymentProof = multer({
  storage: paymentStorage,
  limits: {
    fileSize: 8 * 1024 * 1024
  },
  fileFilter
});

module.exports = {
  uploadProductImage,
  uploadPaymentProof
};