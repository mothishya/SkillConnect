import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell, BookOpen, Bot, CalendarDays, Compass, HelpCircle, LayoutDashboard, LogOut, Menu, MessageSquare,
  Settings, Shield, User, Users, Wrench,
} from "lucide-react";
import Logo from "../components/Logo";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useToast } from "../context/ToastContext";
import { authService, notificationService } from "../services";
import { errorMessage } from "../api";
import { timeAgo } from "../utils/format";

const NAV = [
  { section: "Learn" },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/discover", label: "Discover", icon: Compass },
  { to: "/connections", label: "Connections", icon: Users },
  { to: "/messages", label: "Messages", icon: MessageSquare, badge: "messages" },
  { to: "/sessions", label: "Sessions", icon: CalendarDays },
  { to: "/resources", label: "Resources", icon: BookOpen },
  { to: "/assistant", label: "AI Assistant", icon: Bot },
  { section: "Account" },
  { to: "/profile", label: "My Profile", icon: User },
  { to: "/skills", label: "My Skills", icon: Wrench },
  { to: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/support", label: "Help & Support", icon: HelpCircle },
];

function NotificationsMenu({ onClose }) {
  const { setUnreadNotifications } = useSocket();
  const [items, setItems] = useState(null);
  const navigate = useNavigate();
  useEffect(() => {
    notificationService.list(1).then((d) => setItems(d.notifications.slice(0, 6))).catch(() => setItems([]));
  }, []);
  const open = async (n) => {
    if (!n.isRead) {
      await notificationService.markRead(n._id).catch(() => {});
      setUnreadNotifications((c) => Math.max(0, c - 1));
    }
    onClose();
    if (n.link) navigate(n.link);
  };
  return (
    <div className="dropdown">
      <div className="card-head">
        <h3>Notifications</h3>
        <Link to="/notifications" onClick={onClose} className="small">View all</Link>
      </div>
      {!items ? (
        <div className="card-body"><div className="skeleton" style={{ height: 60 }} /></div>
      ) : !items.length ? (
        <p className="card-body muted mb-0">You're all caught up.</p>
      ) : (
        items.map((n) => (
          <button key={n._id} className={`list-item ${n.isRead ? "" : "unread"}`} style={{ width: "100%", border: 0, background: n.isRead ? "#fff" : undefined, textAlign: "left", cursor: "pointer" }} onClick={() => open(n)}>
            <Avatar user={n.sender} size={32} />
            <span className="grow">
              <span className="small" style={{ display: "block" }}>{n.message}</span>
              <span className="small muted">{timeAgo(n.createdAt)}</span>
            </span>
          </button>
        ))
      )}
    </div>
  );
}

export default function AppLayout() {
  const { user, logout, isAdmin } = useAuth();
  const { unreadNotifications, unreadMessages, connected } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    const close = (e) => notifRef.current && !notifRef.current.contains(e.target) && setNotifOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const badges = { messages: unreadMessages, notifications: unreadNotifications };
  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };
  const resend = async () => {
    try {
      const r = await authService.resendVerification(user.email);
      toast.success(r.emailConfigured ? "Verification email sent." : "Email isn't configured on this server yet — the link was written to the server log.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
        <Link to="/dashboard" className="sidebar-brand"><Logo /> SkillConnect</Link>
        <nav>
          {NAV.map((item, i) =>
            item.section ? (
              <div key={i} className="nav-section">{item.section}</div>
            ) : (
              <NavLink key={item.to} to={item.to} className="nav-link">
                <item.icon aria-hidden="true" /> {item.label}
                {item.badge && badges[item.badge] > 0 && <span className="count">{badges[item.badge] > 99 ? "99+" : badges[item.badge]}</span>}
              </NavLink>
            )
          )}
          {isAdmin && (
            <>
              <div className="nav-section">Administration</div>
              <NavLink to="/admin" className="nav-link"><Shield aria-hidden="true" /> Admin Console</NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-foot">
          <button className="nav-link" style={{ width: "100%", background: "none", border: 0, cursor: "pointer" }} onClick={handleLogout}>
            <LogOut aria-hidden="true" /> Log out
          </button>
        </div>
      </aside>
      <div className={`backdrop ${menuOpen ? "show" : ""}`} onClick={() => setMenuOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu /></button>
          <div className="spacer" />
          {!connected && <span className="badge badge-warning" title="Live updates reconnecting">Reconnecting…</span>}
          <Link to="/messages" className="icon-btn" aria-label={`Messages, ${unreadMessages} unread`}>
            <MessageSquare />
            {unreadMessages > 0 && <span className="dot-count">{unreadMessages > 9 ? "9+" : unreadMessages}</span>}
          </Link>
          <div style={{ position: "relative" }} ref={notifRef}>
            <button className="icon-btn" onClick={() => setNotifOpen((o) => !o)} aria-label={`Notifications, ${unreadNotifications} unread`} aria-expanded={notifOpen}>
              <Bell />
              {unreadNotifications > 0 && <span className="dot-count">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span>}
            </button>
            {notifOpen && <NotificationsMenu onClose={() => setNotifOpen(false)} />}
          </div>
          <Link to="/profile" className="user-chip" style={{ textDecoration: "none", color: "inherit" }}>
            <Avatar user={user} size={32} />
            <span className="name">{user.name}</span>
          </Link>
        </header>
        {!user.isEmailVerified && (
          <div className="verify-banner">
            Please verify your email address ({user.email}).
            <button className="btn btn-sm btn-outline" onClick={resend}>Resend link</button>
          </div>
        )}
        <main className="page" id="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
