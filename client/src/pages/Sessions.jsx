import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarDays, CalendarX, Check, CheckCircle2, Clock, Link2, RefreshCw, Star, X } from "lucide-react";
import { reviewService, sessionService } from "../services";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import Avatar from "../components/Avatar";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import { StarInput } from "../components/StarRating";
import { EmptyState, ErrorState, SkeletonList, Spinner } from "../components/States";
import { capitalize, formatDateTime, localInputToISO, toLocalInput } from "../utils/format";

const TABS = [["upcoming", "Upcoming"], ["pending", "Requests"], ["past", "History"]];
const STATUS_BADGE = { pending: "badge-warning", accepted: "badge-teal", completed: "badge-success", cancelled: "badge-danger", rejected: "badge-danger" };

function ActionModal({ kind, session, onClose, onDone }) {
  const toast = useToast();
  const [value, setValue] = useState(kind === "reschedule" ? toLocalInput(session.scheduledAt) : "");
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);
  const titles = { accept: "Accept session", cancel: "Cancel session", reschedule: "Reschedule session", review: "Review your session" };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (kind === "accept") await sessionService.accept(session._id, value.trim() || undefined);
      if (kind === "cancel") await sessionService.cancel(session._id, value);
      if (kind === "reschedule") await sessionService.reschedule(session._id, localInputToISO(value));
      if (kind === "review") await reviewService.create({ sessionId: session._id, rating, comment: value });
      toast.success({ accept: "Session accepted", cancel: "Session cancelled", reschedule: "Session rescheduled", review: "Thanks for your review" }[kind]);
      onDone();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={titles[kind]} onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Close</button><button className={`btn ${kind === "cancel" ? "btn-danger" : "btn-primary"}`} form="action-form" disabled={busy}>{busy ? <Spinner small /> : titles[kind].split(" ")[0]}</button></>}>
      <form id="action-form" onSubmit={submit}>
        {kind === "accept" && <div className="field mb-0"><label htmlFor="a-link">Meeting link (optional)</label><input id="a-link" type="url" className="input" placeholder="https://meet.google.com/…" value={value} onChange={(e) => setValue(e.target.value)} /><span className="field-hint">Or agree on a place in chat.</span></div>}
        {kind === "cancel" && <div className="field mb-0"><label htmlFor="a-reason">Reason (shared with your partner)</label><textarea id="a-reason" className="textarea" maxLength={300} value={value} onChange={(e) => setValue(e.target.value)} /></div>}
        {kind === "reschedule" && <div className="field mb-0"><label htmlFor="a-when">New date & time</label><input id="a-when" type="datetime-local" className="input" required min={toLocalInput(Date.now() + 3600000)} value={value} onChange={(e) => setValue(e.target.value)} /><span className="field-hint">If you're the learner, your mentor will need to confirm the new time.</span></div>}
        {kind === "review" && (
          <>
            <div className="field"><span className="label">Rating</span><StarInput value={rating} onChange={setRating} /></div>
            <div className="field mb-0"><label htmlFor="a-comment">Feedback</label><textarea id="a-comment" className="textarea" maxLength={1000} value={value} onChange={(e) => setValue(e.target.value)} placeholder="What went well? What could be better?" /></div>
          </>
        )}
      </form>
    </Modal>
  );
}

export default function Sessions() {
  const { user } = useAuth();
  const toast = useToast();
  const { subscribe } = useSocket();
  const [params, setParams] = useSearchParams();
  const scope = TABS.some(([t]) => t === params.get("scope")) ? params.get("scope") : "upcoming";
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true });
  const [reviewed, setReviewed] = useState([]);
  const [modal, setModal] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    Promise.all([sessionService.list(scope, page), reviewService.mine()])
      .then(([s, r]) => alive && (setState({ items: s.sessions, pagination: s.pagination }), setReviewed(r.reviewed)))
      .catch((e) => alive && setState({ error: errorMessage(e) }));
    return () => { alive = false; };
  }, [scope, page, tick]);
  useEffect(() => subscribe((evt, n) => evt === "notification:new" && n.type?.startsWith("session") && setTick((t) => t + 1)), [subscribe]);

  const quick = async (fn, msg) => {
    try {
      await fn();
      toast.success(msg);
      setTick((t) => t + 1);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <div className="page-head"><div><h1>Learning sessions</h1><p>Times are shown in your local time zone.</p></div><Link to="/discover" className="btn btn-primary">Book a new session</Link></div>
      <div className="tabs" role="tablist">
        {TABS.map(([t, l]) => <button key={t} role="tab" aria-selected={scope === t} className={`tab ${scope === t ? "active" : ""}`} onClick={() => { setPage(1); setParams({ scope: t }); }}>{l}</button>)}
      </div>
      {state.error ? <ErrorState message={state.error} onRetry={() => setTick((t) => t + 1)} /> : state.loading && !state.items ? <SkeletonList rows={3} height={96} /> : (
        <section className="card">
          {state.items?.length ? state.items.map((s) => {
            const iAmMentor = s.mentor._id === user._id;
            const other = iAmMentor ? s.learner : s.mentor;
            const started = new Date(s.scheduledAt) <= new Date();
            return (
              <div key={s._id} className="list-item" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
                <Avatar user={other} size={44} />
                <div className="grow" style={{ minWidth: 220 }}>
                  <div className="row wrap"><strong>{s.skill?.name}</strong><span className={`badge ${STATUS_BADGE[s.status]}`}>{capitalize(s.status)}</span><span className="badge">{iAmMentor ? "You teach" : "You learn"}</span></div>
                  <div className="small">with <Link to={`/students/${other._id}`}>{other.name}</Link></div>
                  <div className="small muted row wrap" style={{ gap: 12 }}>
                    <span><CalendarDays size={13} style={{ verticalAlign: -2 }} /> {formatDateTime(s.scheduledAt)}</span>
                    <span><Clock size={13} style={{ verticalAlign: -2 }} /> {s.durationMinutes} min</span>
                  </div>
                  {s.description && <p className="small mt-1 mb-0">{s.description}</p>}
                  {s.meetingLink && s.status === "accepted" && <a className="small row mt-1" href={s.meetingLink} target="_blank" rel="noopener noreferrer"><Link2 size={14} /> Join meeting</a>}
                  {s.status === "cancelled" && s.cancelReason && <p className="small muted mt-1 mb-0">Reason: {s.cancelReason}</p>}
                </div>
                <div className="row wrap" style={{ justifyContent: "flex-end" }}>
                  {s.status === "pending" && iAmMentor && <>
                    <button className="btn btn-teal btn-sm" onClick={() => setModal({ kind: "accept", session: s })}><Check /> Accept</button>
                    <button className="btn btn-outline btn-sm" onClick={() => quick(() => sessionService.reject(s._id), "Session declined")}><X /> Decline</button>
                  </>}
                  {s.status === "pending" && !iAmMentor && <span className="small muted">Waiting for {other.name.split(" ")[0]}</span>}
                  {["pending", "accepted"].includes(s.status) && !started && <button className="btn btn-outline btn-sm" onClick={() => setModal({ kind: "reschedule", session: s })}><RefreshCw /> Reschedule</button>}
                  {s.status === "accepted" && started && <button className="btn btn-primary btn-sm" onClick={() => quick(() => sessionService.complete(s._id), "Marked as completed")}><CheckCircle2 /> Mark complete</button>}
                  {["pending", "accepted"].includes(s.status) && <button className="btn btn-ghost btn-sm" onClick={() => setModal({ kind: "cancel", session: s })}><CalendarX /> Cancel</button>}
                  {s.status === "completed" && !reviewed.includes(s._id) && <button className="btn btn-primary btn-sm" onClick={() => setModal({ kind: "review", session: s })}><Star /> Leave review</button>}
                  {s.status === "completed" && reviewed.includes(s._id) && <span className="badge badge-success">Reviewed</span>}
                </div>
              </div>
            );
          }) : (
            <EmptyState icon={CalendarDays} title={scope === "upcoming" ? "No upcoming sessions" : scope === "pending" ? "No pending requests" : "No past sessions"}>
              {scope === "upcoming" ? "Find a student who teaches what you want to learn and book a session from their profile." : ""}
            </EmptyState>
          )}
        </section>
      )}
      <Pagination pagination={state.pagination} onPage={setPage} />
      {modal && <ActionModal {...modal} onClose={() => setModal(null)} onDone={() => setTick((t) => t + 1)} />}
    </>
  );
}
