const { Server } = require("socket.io");
const { env } = require("../config/env");
const logger = require("../utils/logger");
const { resolveUser } = require("../middleware/auth");
const Conversation = require("../models/Conversation");

let io = null;
const online = new Map(); // userId -> number of open sockets

const parseCookies = (header = "") =>
  Object.fromEntries(
    header
      .split(";")
      .map((p) => p.trim().split("="))
      .filter((p) => p[0])
      .map(([k, ...v]) => [k, decodeURIComponent(v.join("="))])
  );

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URLS, credentials: true },
  });

  // Authenticate every socket with the same HttpOnly JWT cookie used by the REST API.
  io.use(async (socket, next) => {
    try {
      // Prefer the short-lived handshake token; fall back to the auth cookie.
      const handshakeToken = socket.handshake.auth && socket.handshake.auth.token;
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const user = handshakeToken
        ? await resolveUser(handshakeToken, { socket: true })
        : cookies.token && (await resolveUser(cookies.token));
      if (!user || user.status !== "active") return next(new Error("unauthorized"));
      socket.userId = user._id.toString();
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const uid = socket.userId;
    socket.join(`user:${uid}`);
    online.set(uid, (online.get(uid) || 0) + 1);
    if (online.get(uid) === 1) io.emit("presence", { userId: uid, online: true });

    socket.on("presence:query", (ids, ack) => {
      if (typeof ack !== "function" || !Array.isArray(ids)) return;
      ack(Object.fromEntries(ids.slice(0, 200).map((id) => [id, online.has(String(id))])));
    });

    // Typing indicators are relayed only to the other participant of a conversation
    // the sender actually belongs to.
    socket.on("typing", async ({ conversationId, isTyping } = {}) => {
      try {
        const convo = await Conversation.findOne({ _id: conversationId, participants: uid }).lean();
        if (!convo) return;
        convo.participants
          .map(String)
          .filter((p) => p !== uid)
          .forEach((p) => io.to(`user:${p}`).emit("typing", { conversationId, userId: uid, isTyping: !!isTyping }));
      } catch {
        /* ignore malformed ids */
      }
    });

    socket.on("disconnect", () => {
      const n = (online.get(uid) || 1) - 1;
      if (n <= 0) {
        online.delete(uid);
        io.emit("presence", { userId: uid, online: false });
      } else online.set(uid, n);
    });
  });

  logger.info("Socket.IO ready");
  return io;
}

const emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${String(userId)}`).emit(event, payload);
};

const isOnline = (userId) => online.has(String(userId));

module.exports = { initSocket, emitToUser, isOnline };
