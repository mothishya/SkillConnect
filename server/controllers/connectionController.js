const Connection = require("../models/Connection");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { ok, parsePagination, pageMeta } = require("../utils/response");
const { notify } = require("../services/notificationService");
const { isOnline } = require("../sockets");

const PERSON = "name avatar college department ratingAverage ratingCount";

exports.send = async (req, res) => {
  const { recipientId, message } = req.body;
  if (recipientId === String(req.user._id)) throw new AppError("You can't connect with yourself.", 400);
  const recipient = await User.findOne({ _id: recipientId, status: "active" });
  if (!recipient) throw new AppError("Student not found.", 404);

  const pairKey = Connection.pairKeyFor(req.user._id, recipientId);
  let connection = await Connection.findOne({ pairKey });
  if (connection) {
    if (connection.status === "accepted") throw new AppError("You're already connected.", 409);
    if (connection.status === "pending") {
      throw new AppError(
        String(connection.requester) === String(req.user._id)
          ? "Your request is already pending."
          : "This student already sent you a request — accept it from your Connections page.",
        409
      );
    }
    // A previously rejected pair may try again; the record is reused to keep one per pair.
    Object.assign(connection, { requester: req.user._id, recipient: recipientId, status: "pending", message, respondedAt: undefined });
    await connection.save();
  } else {
    connection = await Connection.create({ requester: req.user._id, recipient: recipientId, message, pairKey });
  }

  await notify({
    recipient: recipientId,
    sender: req.user._id,
    type: "connection_request",
    message: `${req.user.name} wants to connect with you.`,
    link: "/connections?tab=incoming",
  });
  return ok(res, { connection }, "Connection request sent.", 201);
};

exports.list = async (req, res) => {
  const { type } = req.validatedQuery;
  const { page, limit, skip } = parsePagination(req.validatedQuery, { defaultLimit: 20 });
  const me = req.user._id;
  const filter =
    type === "incoming"
      ? { recipient: me, status: "pending" }
      : type === "sent"
        ? { requester: me, status: "pending" }
        : { $or: [{ requester: me }, { recipient: me }], status: "accepted" };

  const [items, total] = await Promise.all([
    Connection.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).populate("requester recipient", PERSON).lean(),
    Connection.countDocuments(filter),
  ]);
  const connections = items.map((c) => {
    const other = String(c.requester._id) === String(me) ? c.recipient : c.requester;
    return { _id: c._id, status: c.status, message: c.message, createdAt: c.createdAt, updatedAt: c.updatedAt, user: { ...other, online: isOnline(other._id) } };
  });
  return ok(res, { connections, pagination: pageMeta(page, limit, total) });
};

exports.counts = async (req, res) => {
  const me = req.user._id;
  const [incoming, sent, accepted] = await Promise.all([
    Connection.countDocuments({ recipient: me, status: "pending" }),
    Connection.countDocuments({ requester: me, status: "pending" }),
    Connection.countDocuments({ $or: [{ requester: me }, { recipient: me }], status: "accepted" }),
  ]);
  return ok(res, { counts: { incoming, sent, accepted } });
};

const respond = (status) => async (req, res) => {
  const connection = await Connection.findOne({ _id: req.params.id, recipient: req.user._id, status: "pending" });
  if (!connection) throw new AppError("Request not found or already handled.", 404);
  connection.status = status;
  connection.respondedAt = new Date();
  await connection.save();
  await notify({
    recipient: connection.requester,
    sender: req.user._id,
    type: status === "accepted" ? "connection_accepted" : "connection_rejected",
    message: status === "accepted" ? `${req.user.name} accepted your connection request.` : `${req.user.name} declined your connection request.`,
    link: status === "accepted" ? `/students/${req.user._id}` : "/discover",
  });
  return ok(res, { connection }, status === "accepted" ? "Connection accepted." : "Request declined.");
};

exports.accept = respond("accepted");
exports.reject = respond("rejected");

// Cancels a pending request you sent, or removes an accepted connection.
exports.remove = async (req, res) => {
  const me = req.user._id;
  const connection = await Connection.findOne({ _id: req.params.id, $or: [{ requester: me }, { recipient: me }] });
  if (!connection) throw new AppError("Connection not found.", 404);
  if (connection.status === "pending" && String(connection.requester) !== String(me)) {
    throw new AppError("Use reject to decline a request you received.", 400);
  }
  if (connection.status === "rejected") throw new AppError("Connection not found.", 404);
  await connection.deleteOne();
  return ok(res, {}, connection.status === "pending" ? "Request cancelled." : "Connection removed.");
};

exports.status = async (req, res) => {
  const connection = await Connection.findOne({ pairKey: Connection.pairKeyFor(req.user._id, req.params.userId) }).lean();
  return ok(res, {
    connection: connection ? { id: connection._id, status: connection.status, outgoing: String(connection.requester) === String(req.user._id) } : null,
  });
};
