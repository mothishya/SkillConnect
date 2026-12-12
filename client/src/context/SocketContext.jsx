import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import api, { SOCKET_URL } from "../api";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { chatService, notificationService } from "../services";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [online, setOnline] = useState({});
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const listeners = useRef(new Set());

  const refreshCounts = useCallback(async () => {
    if (!user) return;
    try {
      const [n, c] = await Promise.all([notificationService.unreadCount(), chatService.list()]);
      setUnreadNotifications(n.unread);
      setUnreadMessages(c.totalUnread);
    } catch {
      /* counts are best-effort */
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    refreshCounts();
    // A fresh short-lived token is fetched for every (re)connection attempt.
    const s = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      auth: (cb) => api.get("/auth/socket-token").then((r) => cb({ token: r.data.token })).catch(() => cb({})),
    });
    setSocket(s);
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("presence", ({ userId, online: isOn }) => setOnline((o) => ({ ...o, [userId]: isOn })));
    s.on("notification:new", (n) => {
      setUnreadNotifications((c) => c + 1);
      toast.info(n.message);
      listeners.current.forEach((fn) => fn("notification:new", n));
    });
    s.on("message:new", (payload) => {
      if (String(payload.message.sender) !== String(user._id) && !window.location.pathname.startsWith(`/messages/${payload.conversationId}`)) {
        setUnreadMessages((c) => c + 1);
      }
      listeners.current.forEach((fn) => fn("message:new", payload));
    });
    s.on("message:read", (p) => listeners.current.forEach((fn) => fn("message:read", p)));
    s.on("typing", (p) => listeners.current.forEach((fn) => fn("typing", p)));
    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [user, toast, refreshCounts]);

  // Components subscribe to raw socket events through this helper.
  const subscribe = useCallback((fn) => {
    listeners.current.add(fn);
    return () => listeners.current.delete(fn);
  }, []);

  const queryPresence = useCallback(
    (ids) => {
      if (!socket || !ids.length) return;
      socket.emit("presence:query", ids, (map) => setOnline((o) => ({ ...o, ...map })));
    },
    [socket]
  );

  const value = useMemo(
    () => ({ socket, connected, online, subscribe, queryPresence, unreadNotifications, setUnreadNotifications, unreadMessages, setUnreadMessages, refreshCounts }),
    [socket, connected, online, subscribe, queryPresence, unreadNotifications, unreadMessages, refreshCounts]
  );
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);
