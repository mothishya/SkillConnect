import { Link } from "react-router-dom";
import Logo from "../components/Logo";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-wrap">
      <aside className="auth-side">
        <Link to="/" className="row" style={{ color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, textDecoration: "none" }}>
          <Logo /> SkillConnect
        </Link>
        <div>
          <h2>Learn from peers who've just mastered what you're learning.</h2>
          <p>Swap skills with students across departments and colleges — and grow together.</p>
        </div>
        <p className="small mb-0">Peer-to-peer skill exchange for students</p>
      </aside>
      <main className="auth-main">
        <div className="auth-box">
          <Link to="/" className="row mb-3" style={{ textDecoration: "none", color: "var(--ink)", fontFamily: "var(--font-display)", fontWeight: 700 }}>
            <Logo size={28} /> SkillConnect
          </Link>
          <h1>{title}</h1>
          {subtitle && <p className="muted mb-3">{subtitle}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}
