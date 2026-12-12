const multer = require("multer");
const AppError = require("../utils/AppError");

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const DOC_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
];

const make = (allowed, maxMb) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (allowed.includes(file.mimetype)) return cb(null, true);
      cb(new AppError(`Unsupported file type: ${file.mimetype}`, 400));
    },
  });

module.exports = {
  imageUpload: make(IMAGE_TYPES, 5),
  documentUpload: make([...IMAGE_TYPES, ...DOC_TYPES], 10),
  IMAGE_TYPES,
};
