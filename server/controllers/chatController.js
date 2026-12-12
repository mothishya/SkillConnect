const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Connection = require("../models/Connection");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { emitToUser, isOnline } = require("../sockets");
const { uploadBuffer } = require("../services/uploadService");
const { notify } = require("../services/notificationService");

const PERSON = "name avatar department college lastActiveAt";

async function loadConversation(id, userId) {
  const convo = await Conversation.findOne({ _id: id, participants: userId });
  if (!convo) throw new AppError("Conversation not found.", 404);
  return convo;
}

exports.list = async (req, res) => {
  const me = req.user._id;
  const convos = await Conversation.find({ participants: me })
    .sort({ lastMessageAt: -1 })
    .limit(100)
    .populate("participants", PERSON)
    .populate("lastMessage")
    .lean();
  const unread = await Message.aggregate([
    { $match: { conversation: { $in: convos.map((c) => c._id) }, sender: { $ne: me }, readBy: { $ne: me } } },
    { $group: { _id: "$conversation", n: { $sum: 1 } } },
  ]);
  const unreadMap = new Map(unread.map((u) => [String(u._id), u.n]));
  const conversations = convos.map((c) => {
    const other = c.participants.find((p) => String(p._id) !== String(me)) || c.participants[0];
    return {
      _id: c._id,
      user: { ...other, online: isOnline(other._id) },
      lastMessage: c.lastMessage,
      lastMessageAt: c.lastMessageAt,
      unread: unreadMap.get(String(c._id)) || 0,
    };
  });
  return ok(res, { conversations, totalUnread: unread.reduce((s, u) => s + u.n, 0) });
};

// Opens (or creates) a conversation. Chat is limited to accepted connections.
exports.start = async (req, res) => {
  const { userId } = req.body;
  if (userId === String(req.user._id)) throw new AppError("You can't message yourself.", 400);
  const connected = await Connection.exists({ pairKey: Connection.pairKeyFor(req.user._id, userId), status: "accepted" });
  if (!connected) throw new AppError("Connect with this student before messaging them.", 403);
  const other = await User.exists({ _id: userId, status: "active" });
  if (!other) throw new AppError("Student not found.", 404);

  const pairKey = Connection.pairKeyFor(req.user._id, userId);
  const convo = await Conversation.findOneAndUpdate(
    { pairKey },
    { $setOnInsert: { participants: [req.user._id, userId], pairKey, lastMessageAt: new Date() } },
    { upsert: true, returnDocument: "after" }
  ).populate("participants", PERSON);
  const otherUser = convo.participants.find((p) => String(p._id) !== String(req.user._id));
  return ok(res, { conversation: { _id: convo._id, user: { ...otherUser.toJSON(), online: isOnline(otherUser._id) } } });
};

exports.messages = async (req, res) => {
  await loadConversation(req.params.id, req.user._id);
  const { before, limit = 30 } = req.validatedQuery;
  const filter = { conversation: req.params.id };
  if (before) filter.createdAt = { $lt: new Date(before) };
  const items = await Message.find(filter).sort({ createdAt: -1 }).limit(limit + 1).lean();
  const hasMore = items.length > limit;
  return ok(res, { messages: items.slice(0, limit).reverse(), hasMore });
};

exports.send = async (req, res) => {
  const convo = await loadConversation(req.params.id, req.user._id);
  const text = (req.body.text || "").trim();
  if (!text && !req.file) throw new AppError("Write a message or attach a file.", 400);

  const otherId = convo.participants.find((p) => String(p) !== String(req.user._id));
  // Messaging stays limited to students who are still connected.
  const stillConnected = await Connection.exists({ pairKey: convo.pairKey, status: "accepted" });
  if (!stillConnected) throw new AppError("You are no longer connected with this student.", 403);

  let attachment;
  if (req.file) {
    const up = await uploadBuffer(req.file, "chat");
    attachment = { url: up.url, publicId: up.publicId, name: req.file.originalname, mimeType: req.file.mimetype, kind: up.kind };
  }
  const message = await Message.create({ conversation: convo._id, sender: req.user._id, text, attachment, readBy: [req.user._id] });
  convo.lastMessage = message._id;
  convo.lastMessageAt = message.createdAt;
  await convo.save();

  const payload = message.toJSON();
  emitToUser(otherId, "message:new", { conversationId: String(convo._id), message: payload, sender: { _id: req.user._id, name: req.user.name, avatar: req.user.avatar } });
  emitToUser(req.user._id, "message:new", { conversationId: String(convo._id), message: payload });

  // Only create a bell notification when the recipient isn't online to see the chat badge.
  if (!isOnline(otherId)) {
    notify({ recipient: otherId, sender: req.user._id, type: "message", message: `New message from ${req.user.name}`, link: `/messages/${convo._id}` });
  }
  return ok(res, { message: payload }, undefined, 201);
};

exports.markRead = async (req, res) => {
  const convo = await loadConversation(req.params.id, req.user._id);
  const result = await Message.updateMany(
    { conversation: convo._id, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } }
  );
  if (result.modifiedCount) {
    convo.participants
      .filter((p) => String(p) !== String(req.user._id))
      .forEach((p) => emitToUser(p, "message:read", { conversationId: String(convo._id), readerId: String(req.user._id), at: new Date() }));
  }
  return ok(res, { updated: result.modifiedCount });
};
