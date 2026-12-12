import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Award, CalendarPlus, Clock, ExternalLink, Flag, GraduationCap, Lock, Mail } from "lucide-react";
import useAsync from "../hooks/useAsync";
import { userService } from "../services";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import Avatar from "../components/Avatar";
import ConnectButton from "../components/ConnectButton";
import ReportModal from "../components/ReportModal";
import BookSessionModal from "../components/BookSessionModal";
import { Rating } from "../components/StarRating";
import { EmptyState, ErrorState, SkeletonList } from "../components/States";
import { capitalize, formatDate } from "../utils/format";

export default function StudentProfile() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const { online } = useSocket();
  const { data, setData, loading, error, reload } = useAsync(() => userService.profile(id), [id]);
  const [report, setReport] = useState(null);
  const [booking, setBooking] = useState(false);

  if (loading) return <SkeletonList rows={3} height={140} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { user, skills = [], reviews = [], connection, restricted } = data;
  const isMe = user._id === me._id;
  const offers = skills.filter((s) => s.type === "offer");
  const wants = skills.filter((s) => s.type === "want");
  const setConnection = (c) => setData((d) => ({ ...d, connection: c }));

  return (
    <>
      <section className="card card-pad mb-3">
        <div className="row wrap" style={{ alignItems: "flex-start", gap: 20 }}>
          <Avatar user={user} size={88} online={!restricted ? !!(online[user._id] ?? user.online) : undefined} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="row wrap">
              <h1 className="mb-0">{user.name}</h1>
              {user.role !== "student" && <span className="badge badge-navy">{capitalize(user.role)}</span>}
            </div>
            <p className="muted mb-0"><GraduationCap size={15} style={{ verticalAlign: -2 }} /> {[user.department, user.college, user.yearOfStudy && `Year ${user.yearOfStudy}`].filter(Boolean).join(" · ") || "Student"}</p>
            {!restricted && <div className="mt-1"><Rating value={user.ratingAverage} count={user.ratingCount} /></div>}
            {!restricted && user.availability && <p className="small muted mt-1 mb-0"><Clock size={14} style={{ verticalAlign: -2 }} /> Available: {user.availability}</p>}
            {user.email && !isMe && <p className="small mt-1 mb-0"><Mail size={14} style={{ verticalAlign: -2 }} /> <a href={`mailto:${user.email}`}>{user.email}</a></p>}
          </div>
          <div className="row wrap">
            {isMe ? (
              <Link to="/profile" className="btn btn-outline">Edit profile</Link>
            ) : (
              <>
                <ConnectButton userId={user._id} connection={connection} onChange={setConnection} size="md" />
                {!restricted && offers.length > 0 && <button className="btn btn-teal" onClick={() => setBooking(true)}><CalendarPlus /> Book session</button>}
                <button className="btn btn-ghost btn-icon" onClick={() => setReport({ targetType: "user", targetId: user._id, label: user.name })} aria-label="Report this student" title="Report"><Flag /></button>
              </>
            )}
          </div>
        </div>
      </section>

      {restricted ? (
        <div className="card"><EmptyState icon={Lock} title="This profile is private">{connection?.status === "accepted" ? "" : "Connect with this student to see their full profile."}</EmptyState></div>
      ) : (
        <div className="grid-2" style={{ gridTemplateColumns: "1.5fr 1fr" }}>
          <div className="stack" style={{ gap: 20 }}>
            {user.bio && <section className="card card-pad"><h2>About</h2><p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>{user.bio}</p></section>}
            <section className="card card-pad">
              <h2>Can teach</h2>
              {offers.length ? (
                <div className="stack">
                  {offers.map((s) => (
                    <div key={s._id} className="row-between" style={{ alignItems: "flex-start" }}>
                      <div>
                        <strong>{s.skill.name}</strong> <span className="small muted">· {s.skill.category?.name}</span>
                        {s.description && <p className="small muted mb-0">{s.description}</p>}
                      </div>
                      <span className="row"><span className="badge badge-purple">{capitalize(s.proficiency)}</span>{s.yearsOfExperience > 0 && <span className="badge">{s.yearsOfExperience} yr</span>}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="muted mb-0">No skills listed yet.</p>}
              {wants.length > 0 && (
                <>
                  <hr className="divider" />
                  <h3>Wants to learn</h3>
                  <div className="chips">{wants.map((s) => <span key={s._id} className="chip chip-want">{s.skill.name}</span>)}</div>
                </>
              )}
            </section>
            <section className="card">
              <div className="card-head"><h2>Reviews</h2><Rating value={user.ratingAverage} count={user.ratingCount} /></div>
              {reviews.length ? reviews.map((r) => (
                <div key={r._id} className="list-item" style={{ alignItems: "flex-start" }}>
                  <Avatar user={r.reviewer} size={36} />
                  <div className="grow">
                    <div className="row-between"><strong>{r.reviewer?.name}</strong><span className="small muted">{formatDate(r.createdAt)}</span></div>
                    <div className="small muted">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} {r.session?.skill?.name && `· ${r.session.skill.name}`}</div>
                    {r.comment && <p className="mb-0 mt-1">{r.comment}</p>}
                  </div>
                  {r.reviewer?._id !== me._id && (
                    <button className="btn btn-ghost btn-sm btn-icon" aria-label="Report review" title="Report review" onClick={() => setReport({ targetType: "review", targetId: r._id, label: "review" })}><Flag /></button>
                  )}
                </div>
              )) : <p className="card-body muted mb-0">No reviews yet.</p>}
            </section>
          </div>
          <div className="stack" style={{ gap: 20 }}>
            {(user.links?.github || user.links?.linkedin || user.links?.portfolio) && (
              <section className="card card-pad">
                <h3>Links</h3>
                <div className="stack" style={{ gap: 8 }}>
                  {[["GitHub", user.links.github], ["LinkedIn", user.links.linkedin], ["Portfolio", user.links.portfolio]].filter(([, u]) => u).map(([l, u]) => (
                    <a key={l} href={u} target="_blank" rel="noopener noreferrer" className="row"><ExternalLink size={15} /> {l}</a>
                  ))}
                </div>
              </section>
            )}
            {user.achievements?.length > 0 && (
              <section className="card card-pad">
                <h3>Achievements</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>{user.achievements.map((a) => <li key={a}>{a}</li>)}</ul>
              </section>
            )}
            {user.certificates?.length > 0 && (
              <section className="card card-pad">
                <h3>Certificates</h3>
                <div className="stack" style={{ gap: 8 }}>
                  {user.certificates.map((c) => (
                    <a key={c._id} href={c.url} target="_blank" rel="noopener noreferrer" className="row"><Award size={16} /> {c.title}{c.issuer && <span className="muted small">· {c.issuer}</span>}</a>
                  ))}
                </div>
              </section>
            )}
            {user.learningPreferences && <section className="card card-pad"><h3>Learning preferences</h3><p className="mb-0 muted">{user.learningPreferences}</p></section>}
          </div>
        </div>
      )}
      {report && <ReportModal {...report} onClose={() => setReport(null)} />}
      {booking && <BookSessionModal mentor={user} skills={offers} onClose={() => setBooking(false)} />}
    </>
  );
}
