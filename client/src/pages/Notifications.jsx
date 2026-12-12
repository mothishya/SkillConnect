import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { notificationService } from "../services";
import { useSocket } from "../context/SocketContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import Avatar from "../components/Avatar";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorState, SkeletonList } from "../components/States";
import { timeAgo } from "../utils/format";

export default function Notifications() {
  const { setUnreadNotifications, subscribe } = useSocket();
  const toast = useToast();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    notificationService.list(page, unreadOnly).then((d) => {
      if (!alive) return;
      setState({ items: d.notifications, pagination: d.pagination });
      setUnreadNotifications(d.unread);
    }).catch((e) => alive && setState({ error: errorMessage(e) }));
    return () => { alive = false; };
  }, [page, unreadOnly, tick, setUnreadNotifications]);
  useEffect(() => subscribe((evt) => evt === "notification:new" && setTick((t) => t + 1)), [subscribe]);

  const act = async (fn) => {
    try {
      await fn();
      setTick((t) => t + 1);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Notifications</h1><p>Requests, messages, sessions and reviews.</p></div>
        <div className="row">
          <Link to="/settings" className="btn btn-ghost btn-sm">Preferences</Link>
          <button className="btn btn-outline btn-sm" onClick={() => act(notificationService.markAllRead)}><CheckCheck /> Mark all read</button>
        </div>
      </div>
      <div className="tabs">
        <button className={`tab ${!unreadOnly ? "active" : ""}`} onClick={() => { setPage(1); setUnreadOnly(false); }}>All</button>
        <button className={`tab ${unreadOnly ? "active" : ""}`} onClick={() => { setPage(1); setUnreadOnly(true); }}>Unread</button>
      </div>
      {state.error ? <ErrorState message={state.error} onRetry={() => setTick((t) => t + 1)} /> : state.loading ? <SkeletonList rows={4} height={64} /> : (
        <section className="card">
          {state.items.length ? state.items.map((n) => (
            <div key={n._id} className={`list-item ${n.isRead ? "" : "unread"}`}>
              <Avatar user={n.sender || { name: "SkillConnect" }} size={38} />
              <div className="grow">
                {n.link ? <Link to={n.link} onClick={() => !n.isRead && notificationService.markRead(n._id)} style={{ color: "inherit" }}>{n.message}</Link> : n.message}
                <div className="small muted">{timeAgo(n.createdAt)}</div>
              </div>
              {!n.isRead && <button className="btn btn-ghost btn-sm" onClick={() => act(() => notificationService.markRead(n._id))}>Mark read</button>}
              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => act(() => notificationService.remove(n._id))} aria-label="Delete notification"><Trash2 /></button>
            </div>
          )) : <EmptyState icon={Bell} title={unreadOnly ? "No unread notifications" : "No notifications yet"} />}
        </section>
      )}
      <Pagination pagination={state.pagination} onPage={setPage} />
    </>
  );
}
