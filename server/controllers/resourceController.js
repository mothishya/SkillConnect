const Resource = require("../models/Resource");
const SkillCategory = require("../models/SkillCategory");
const Connection = require("../models/Connection");
const AppError = require("../utils/AppError");
const { ok, parsePagination, pageMeta, escapeRegex } = require("../utils/response");
const { uploadBuffer, deleteAsset } = require("../services/uploadService");

async function connectedIds(userId) {
  const conns = await Connection.find({ $or: [{ requester: userId }, { recipient: userId }], status: "accepted" }).lean();
  return conns.map((c) => (String(c.requester) === String(userId) ? c.recipient : c.requester));
}

async function canAccess(resource, user) {
  if (String(resource.owner._id || resource.owner) === String(user._id)) return true;
  if (["admin", "superadmin"].includes(user.role)) return true;
  if (resource.isHidden) return false;
  if (resource.visibility === "public") return true;
  if (resource.visibility === "connections") {
    return Boolean(await Connection.exists({ pairKey: Connection.pairKeyFor(resource.owner._id || resource.owner, user._id), status: "accepted" }));
  }
  return false;
}

exports.list = async (req, res) => {
  const q = req.validatedQuery;
  const { page, limit, skip } = parsePagination(q, { defaultLimit: 12 });
  let filter;
  if (q.mine === "true") filter = { owner: req.user._id };
  else {
    const friends = await connectedIds(req.user._id);
    filter = {
      isHidden: false,
      $or: [{ visibility: "public" }, { visibility: "connections", owner: { $in: friends } }, { owner: req.user._id }],
    };
  }
  if (q.category) filter.category = q.category;
  if (q.q) filter.$and = [{ $or: [{ title: new RegExp(escapeRegex(q.q), "i") }, { description: new RegExp(escapeRegex(q.q), "i") }] }];
  const [resources, total] = await Promise.all([
    Resource.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("owner", "name avatar").populate("category", "name").lean(),
    Resource.countDocuments(filter),
  ]);
  return ok(res, { resources, pagination: pageMeta(page, limit, total) });
};

exports.create = async (req, res) => {
  const { title, description, categoryId, kind, url, visibility } = req.body;
  if (!(await SkillCategory.exists({ _id: categoryId, isActive: true }))) throw new AppError("Choose a valid category.", 400);
  const doc = { owner: req.user._id, title, description, category: categoryId, kind, visibility };
  if (kind === "link") {
    if (!url) throw new AppError("Add the link you want to share.", 400);
    doc.url = url;
  } else {
    if (!req.file) throw new AppError("Choose a file to upload.", 400);
    const up = await uploadBuffer(req.file, "resources");
    Object.assign(doc, { url: up.url, publicId: up.publicId, fileName: req.file.originalname, mimeType: req.file.mimetype, size: req.file.size });
  }
  const resource = await Resource.create(doc);
  await resource.populate([{ path: "owner", select: "name avatar" }, { path: "category", select: "name" }]);
  return ok(res, { resource }, "Resource shared.", 201);
};

exports.open = async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource || !(await canAccess(resource, req.user))) throw new AppError("Resource not found.", 404);
  resource.downloads += 1;
  await resource.save();
  return ok(res, { url: resource.url, fileName: resource.fileName });
};

exports.remove = async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) throw new AppError("Resource not found.", 404);
  const isOwner = String(resource.owner) === String(req.user._id);
  if (!isOwner && !["admin", "superadmin"].includes(req.user.role)) throw new AppError("You can only delete your own resources.", 403);
  await resource.deleteOne();
  if (resource.publicId) deleteAsset(resource.publicId, resource.mimeType && resource.mimeType.startsWith("image/") ? "image" : "raw");
  return ok(res, {}, "Resource deleted.");
};

exports.canAccess = canAccess;
