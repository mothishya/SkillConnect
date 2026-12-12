import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, MessageSquare, UserMinus, Users, X } from "lucide-react";
import { chatService, connectionService } from "../services";
import { useToast } from "../context/ToastContext";
import { useSocket } from "../context/SocketContext";
import { errorMessage } from "../api";
import Avatar from "../components/Avatar";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorState, SkeletonList } from "../components/States";
import { timeAgo } from "../utils/format";
import { useNavigate } from "react-router-dom";

const TABS = [["accepted", "My connections"], ["incoming", "Requests received"], ["sent", "Requests sent"]];

export default function Connections() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([t]) => t === params.get("tab")) ? params.get("tab") : "accepted";
  const toast = useToast();
  const navigate = useNavigate();
  const { online, subscribe } = useSocket();
  const [counts, setCounts] = useState({});
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    Promise.all([connectionService.list(tab, page), connectionService.counts()])
      .then(([l, c]) => alive && (setState({ items: l.connections, pagination: l.pagination }), setCounts(c.counts)))
      .catch((e) => alive && setState({ error: errorMessage(e) }));
    return () => { alive = false; };
  }, [tab, page, tick]);

  // Refresh when a connection-related notification arrives.
  useEffect(() => subscribe((evt, n) => evt === "notification:new" && n.type?.startsWith("connection") && setTick((t) => t + 1)), [subscribe]);

  const act = async (fn, msg) => {
    try {
      await fn();
      toast.success(msg);
      setTick((t) => t + 1);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const message = async (userId) => {
    try {
      const r = await chatService.start(userId);
      navigate(`/messages/${r.conversation._id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <div className="page-head"><div><h1>Connections</h1><p>People you learn with.</p></div><Link to="/discover" className="btn btn-primary">Find students</Link></div>
      <div className="tabs" role="tablist">
        {TABS.map(([t, label]) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => { setPage(1); setParams({ tab: t }); }}>
            {label} {counts[t] > 0 && <span className={`badge ${t === "incoming" ? "badge-purple" : ""}`}>{counts[t]}</span>}
          </button>
        ))}
      </div>
      {state.error ? <ErrorState message={state.error} onRetry={() => setTick((t) => t + 1)} /> : state.loading && !state.items ? <SkeletonList rows={3} /> : (
        <section className="card">
          {state.items?.length ? state.items.map((c) => (
            <div key={c._id} className="list-item">
              <Avatar user={c.user} size={44} online={!!(online[c.user._id] ?? c.user.online)} />
              <div className="grow">
                <Link to={`/students/${c.user._id}`}><strong>{c.user.name}</strong></Link>
                <div className="small muted truncate">{[c.user.department, c.user.college].filter(Boolean).join(" · ")}</div>
                {c.message && tab !== "accepted" && <div className="small mt-1">“{c.message}”</div>}
                <div className="small muted">{tab === "accepted" ? `Connected ${timeAgo(c.updatedAt)}` : timeAgo(c.createdAt)}</div>
              </div>
              <div className="row wrap" style={{ justifyContent: "flex-end" }}>
                {tab === "incoming" && <>
                  <button className="btn btn-teal btn-sm" onClick={() => act(() => connectionService.accept(c._id), "Connection accepted")}><Check /> Accept</button>
                  <button className="btn btn-outline btn-sm" onClick={() => act(() => connectionService.reject(c._id), "Request declined")}><X /> Decline</button>
                </>}
                {tab === "sent" && <button className="btn btn-outline btn-sm" onClick={() => act(() => connectionService.remove(c._id), "Request cancelled")}>Cancel request</button>}
                {tab === "accepted" && <>
                  <button className="btn btn-outline btn-sm" onClick={() => message(c.user._id)}><MessageSquare /> Message</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => window.confirm(`Remove ${c.user.name} from your connections?`) && act(() => connectionService.remove(c._id), "Connection removed")}><UserMinus /> Remove</button>
                </>}
              </div>
            </div>
          )) : (
            <EmptyState icon={Users} title={tab === "accepted" ? "No connections yet" : tab === "incoming" ? "No pending requests" : "No requests sent"}>
              {tab === "accepted" ? "Discover students and send a connection request to get started." : ""}
            </EmptyState>
          )}
        </section>
      )}
      <Pagination pagination={state.pagination} onPage={setPage} />
    </>
  );
}
