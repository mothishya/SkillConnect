import { Link } from "react-router-dom";
import { ArrowLeftRight, BookOpen, Bot, CalendarCheck, Compass, MessageSquare, ShieldCheck, Star } from "lucide-react";

const FEATURES = [
  [Compass, "purple", "Find the right peer", "Search by skill, department, college and proficiency, or let SkillConnect suggest complementary partners."],
  [MessageSquare, "teal", "Real-time chat", "Message your connections instantly with typing indicators, read receipts and file sharing."],
  [CalendarCheck, "navy", "Book learning sessions", "Request a time, get it confirmed and receive reminders before you meet."],
  [Star, "amber", "Ratings you can trust", "Only students who completed a session together can review each other."],
  [BookOpen, "purple", "Shared resources", "Upload notes and PDFs or share links, organised by skill category."],
  [Bot, "teal", "AI learning assistant", "Generate roadmaps, practice questions and project ideas tailored to your goals."],
];

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow"><ArrowLeftRight size={14} /> Teach what you know · Learn what you don't</span>
            <h1>Your classmates are the best <em>teachers</em> you haven't met yet.</h1>
            <p className="lead">SkillConnect matches students who want to learn a skill with students who can teach it — then gives you chat, scheduling and reviews in one place.</p>
            <div className="row wrap">
              <Link to="/register" className="btn btn-primary btn-lg">Create your free profile</Link>
              <Link to="/login" className="btn btn-outline btn-lg">I already have an account</Link>
            </div>
          </div>
          <div className="swap-visual" aria-hidden="true">
            <div className="swap-card">
              <div className="row mb-2"><span className="avatar" style={{ width: 40, height: 40 }}>AS</span><div><strong>Aarav</strong><div className="small muted">CSE · 3rd year</div></div></div>
              <div className="small muted mb-0">Can teach</div>
              <div className="chips mt-1"><span className="chip chip-offer">React · advanced</span><span className="chip chip-offer">JavaScript</span></div>
              <div className="small muted mt-2">Wants to learn</div>
              <div className="chips mt-1"><span className="chip chip-want">UI/UX Design</span></div>
            </div>
            <div className="swap-link"><ArrowLeftRight size={22} /></div>
            <div className="swap-card">
              <div className="row mb-2"><span className="avatar" style={{ width: 40, height: 40, background: "var(--teal-100)", color: "var(--teal-600)" }}>DM</span><div><strong>Diya</strong><div className="small muted">IT · 4th year</div></div></div>
              <div className="small muted">Can teach</div>
              <div className="chips mt-1"><span className="chip chip-offer">Figma · expert</span><span className="chip chip-offer">UI/UX Design</span></div>
              <div className="small muted mt-2">Wants to learn</div>
              <div className="chips mt-1"><span className="chip chip-want">React</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="container">
          <div className="section-head">
            <h2 style={{ fontSize: "1.8rem" }}>Everything a skill swap needs</h2>
            <p>Built for students: no followers, no feeds — just finding people to learn with and making it happen.</p>
          </div>
          <div className="grid-3">
            {FEATURES.map(([Icon, tone, title, text]) => (
              <div key={title} className="card feature">
                <div className={`stat-icon tone-${tone}`}><Icon /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="how" style={{ background: "#fff", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
        <div className="container">
          <div className="section-head">
            <h2 style={{ fontSize: "1.8rem" }}>How it works</h2>
            <p>From sign-up to your first session in four steps.</p>
          </div>
          <div className="grid-2 steps">
            {[
              ["List your skills", "Add what you can teach and what you want to learn, with your level and experience."],
              ["Get matched", "Browse students or open your recommendations — ranked by complementary skills and ratings."],
              ["Connect and chat", "Send a connection request, then plan the details in real-time chat."],
              ["Learn and review", "Book a session, meet up, mark it complete and leave an honest review."],
            ].map(([t, d]) => (
              <div key={t} className="card step"><h3>{t}</h3><p className="muted mb-0">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Ready to swap your first skill?</h2>
              <p><ShieldCheck size={16} style={{ verticalAlign: -3 }} /> Free for students. Your contact details stay private until you choose to share them.</p>
            </div>
            <Link to="/register" className="btn btn-teal btn-lg">Get started</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
