const { cloudinary, isCloudinaryConfigured } = require("../config/cloudinary");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

const ensureConfigured = () => {
  if (!isCloudinaryConfigured) {
    throw new AppError(
      "File uploads are not configured on this server. Add the CLOUDINARY_* environment variables.",
      503
    );
  }
};

// Uploads an in-memory multer file to Cloudinary. Images use the image pipeline,
// everything else is stored as a raw asset so PDFs/docs download unchanged.
function uploadBuffer(file, folder) {
  ensureConfigured();
  const isImage = file.mimetype.startsWith("image/");
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `skillconnect/${folder}`,
        resource_type: isImage ? "image" : "raw",
        use_filename: true,
        unique_filename: true,
        ...(isImage && folder === "avatars"
          ? { transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }] }
          : {}),
      },
      (error, result) => {
        if (error) return reject(new AppError(`Upload failed: ${error.message}`, 502));
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
          kind: isImage ? "image" : "file",
        });
      }
    );
    stream.end(file.buffer);
  });
}

async function deleteAsset(publicId, resourceType = "image") {
  if (!publicId || !isCloudinaryConfigured) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (error) {
    logger.warn(`Cloudinary delete failed for ${publicId}: ${error.message}`);
  }
}

module.exports = { uploadBuffer, deleteAsset, isCloudinaryConfigured };
