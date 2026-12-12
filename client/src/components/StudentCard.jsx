import { Link } from "react-router-dom";
import { GraduationCap, Sparkles } from "lucide-react";
import Avatar from "./Avatar";
import ConnectButton from "./ConnectButton";
import { Rating } from "./StarRating";
import { useSocket } from "../context/SocketContext";

export default function StudentCard({ student, reasons, aiReason, onConnectionChange }) {
  const { online } = useSocket() || {};
  const isOnline = online?.[student._id] ?? student.online;
  const offered = student.skillsOffered || [];
  return (
    <article className="card student-card">
      <div className="row" style={{ alignItems: "flex-start" }}>
        <Avatar user={student} size={48} online={!!isOnline} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <Link to={`/students/${student._id}`} className="name truncate" style={{ display: "block" }}>
            {student.name}
          </Link>
          <div className="small muted truncate">
            <GraduationCap size={13} style={{ verticalAlign: -2 }} /> {[student.department, student.college].filter(Boolean).join(" · ") || "Student"}
          </div>
          <Rating value={student.ratingAverage} count={student.ratingCount} />
        </div>
      </div>
      {student.bio && <p className="small muted mb-0" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{student.bio}</p>}
      {offered.length > 0 && (
        <div>
          <div className="label mb-0" style={{ marginBottom: 6 }}>Can teach</div>
          <div className="chips">
            {offered.slice(0, 4).map((s) => (
              <span key={s.name} className="chip chip-offer">{s.name} · {s.proficiency}</span>
            ))}
            {offered.length > 4 && <span className="chip">+{offered.length - 4}</span>}
          </div>
        </div>
      )}
      {student.skillsWanted?.length > 0 && (
        <div>
          <div className="label" style={{ marginBottom: 6 }}>Wants to learn</div>
          <div className="chips">
            {student.skillsWanted.slice(0, 3).map((s) => <span key={s} className="chip chip-want">{s}</span>)}
          </div>
        </div>
      )}
      {(aiReason || reasons?.length > 0) && (
        <div className="alert alert-info small" style={{ padding: "8px 10px" }}>
          <Sparkles aria-hidden="true" />
          <span>{aiReason || reasons.slice(0, 2).join(" · ")}</span>
        </div>
      )}
      <div className="row" style={{ marginTop: "auto" }}>
        <ConnectButton userId={student._id} connection={student.connection} onChange={onConnectionChange} />
        <Link to={`/students/${student._id}`} className="btn btn-ghost btn-sm">View profile</Link>
      </div>
    </article>
  );
}
