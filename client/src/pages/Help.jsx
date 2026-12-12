import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, LifeBuoy, ShieldCheck } from "lucide-react";

const FAQ = [
  ["How do matches work?", "SkillConnect compares the skills you want to learn with skills other students offer. Mutual swaps, proficiency, experience, ratings and a shared college or department raise a match. When the AI service is configured, Gemini re-ranks those same real students and explains why — it never invents profiles."],
  ["Who can message me?", "Only students you've connected with. Remove a connection at any time from the Connections page and they can no longer message you."],
  ["Who can see my profile?", "Choose Public, Connections only or Private in Settings. Your email and registration number stay hidden unless you switch them on."],
  ["How do sessions work?", "Request a time from a student's profile. They accept or decline, either of you can reschedule or cancel, and both of you get a reminder an hour before. After it happens, mark it complete to leave a review."],
  ["Why can't I review someone?", "Reviews are limited to participants of a completed session, once per session, so ratings reflect real learning."],
  ["What file types can I upload?", "Profile pictures: JPG, PNG, WebP or GIF up to 5 MB. Resources, certificates and chat attachments: PDF, Word, PowerPoint, text or images up to 10 MB."],
  ["How do I report something?", "Use the Report button on a profile, review, resource or message. An admin reviews every report and you'll get a notification when it's handled."],
  ["How do I delete my account?", "Go to Settings → Danger zone and request deletion. An admin processes the request; you can withdraw it until then."],
];

export default function Help({ inApp }) {
  const [open, setOpen] = useState(0);
  return (
    <div className={inApp ? "" : "container section"} style={{ maxWidth: 860 }}>
      <div className="page-head">
        <div>
          <h1>Help & support</h1>
          <p>Answers to common questions about SkillConnect.</p>
        </div>
      </div>
      <div className="card">
        {FAQ.map(([q, a], i) => (
          <div key={q} style={{ borderBottom: i < FAQ.length - 1 ? "1px solid var(--line-2)" : 0 }}>
            <button className="row-between" style={{ width: "100%", padding: "16px 20px", background: "none", border: 0, cursor: "pointer", textAlign: "left", fontWeight: 600 }} aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              {q}
              <ChevronDown size={18} style={{ transform: open === i ? "rotate(180deg)" : "none", transition: "transform .15s", flex: "none" }} />
            </button>
            {open === i && <p className="muted" style={{ padding: "0 20px 16px", margin: 0 }}>{a}</p>}
          </div>
        ))}
      </div>
      <div className="grid-2 mt-3">
        <div className="card card-pad">
          <div className="stat-icon tone-teal mb-2"><LifeBuoy /></div>
          <h3>Still stuck?</h3>
          <p className="muted mb-0">Contact your college's SkillConnect admin team, or report a problem from any profile, review or resource.</p>
        </div>
        <div className="card card-pad">
          <div className="stat-icon tone-purple mb-2"><ShieldCheck /></div>
          <h3>Safety first</h3>
          <p className="muted mb-0">Meet in public campus spaces or use video calls for first sessions. {inApp ? <Link to="/settings">Review your privacy settings.</Link> : null}</p>
        </div>
      </div>
    </div>
  );
}
