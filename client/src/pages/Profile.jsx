import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Award, Camera, Eye, Plus, Trash2, Upload, X } from "lucide-react";
import { userService } from "../services";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import Avatar from "../components/Avatar";
import Modal from "../components/Modal";
import { Spinner } from "../components/States";

const toForm = (u) => ({
  name: u.name || "", college: u.college || "", department: u.department || "", yearOfStudy: u.yearOfStudy || "",
  registrationNumber: u.registrationNumber || "", bio: u.bio || "", experienceLevel: u.experienceLevel || "",
  learningPreferences: u.learningPreferences || "", availability: u.availability || "",
  achievements: u.achievements || [], links: { github: u.links?.github || "", linkedin: u.links?.linkedin || "", portfolio: u.links?.portfolio || "" },
});

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(user));
  const [achievement, setAchievement] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [certOpen, setCertOpen] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => setForm(toForm(user)), [user]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setLink = (k) => (e) => setForm((f) => ({ ...f, links: { ...f.links, [k]: e.target.value.trim() } }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body = { ...form, yearOfStudy: form.yearOfStudy ? Number(form.yearOfStudy) : null };
      const r = await userService.update(body);
      setUser(r.user);
      toast.success("Profile saved");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Images must be under 5 MB.");
    setUploading(true);
    try {
      const r = await userService.uploadAvatar(file);
      setUser(r.user);
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    try {
      const r = await userService.removeAvatar();
      setUser(r.user);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const addAchievement = () => {
    const a = achievement.trim();
    if (!a || form.achievements.includes(a)) return;
    setForm((f) => ({ ...f, achievements: [...f.achievements, a].slice(0, 20) }));
    setAchievement("");
  };

  const removeCert = async (id) => {
    try {
      const r = await userService.removeCertificate(id);
      setUser(r.user);
      toast.success("Certificate removed");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>My profile</h1><p>This is what other students see when they find you.</p></div>
        <Link to={`/students/${user._id}`} className="btn btn-outline"><Eye /> Preview public profile</Link>
      </div>
      <div className="grid-2" style={{ gridTemplateColumns: "320px 1fr", alignItems: "start" }}>
        <div className="stack" style={{ gap: 20 }}>
          <section className="card card-pad" style={{ textAlign: "center" }}>
            <div style={{ display: "inline-block" }}><Avatar user={user} size={112} /></div>
            <h2 className="mt-2 mb-0">{user.name}</h2>
            <p className="small muted">{user.email}</p>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={onAvatar} />
            <div className="row" style={{ justifyContent: "center" }}>
              <button className="btn btn-outline btn-sm" onClick={() => fileRef.current.click()} disabled={uploading}>{uploading ? <Spinner small /> : <Camera />} {user.avatar?.url ? "Change photo" : "Upload photo"}</button>
              {user.avatar?.url && <button className="btn btn-ghost btn-sm" onClick={removeAvatar}>Remove</button>}
            </div>
            <hr className="divider" />
            <div className="row-between small"><span>Profile completion</span><strong>{user.profileCompletion}%</strong></div>
            <div className="progress mt-1"><span style={{ width: `${user.profileCompletion}%` }} /></div>
          </section>
          <section className="card card-pad">
            <div className="row-between mb-2"><h3 className="mb-0">Certificates</h3><button className="btn btn-outline btn-sm" onClick={() => setCertOpen(true)}><Upload /> Add</button></div>
            {user.certificates?.length ? (
              <div className="stack" style={{ gap: 8 }}>
                {user.certificates.map((c) => (
                  <div key={c._id} className="row-between">
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="row truncate"><Award size={16} /> {c.title}</a>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => removeCert(c._id)} aria-label={`Remove ${c.title}`}><Trash2 /></button>
                  </div>
                ))}
              </div>
            ) : <p className="small muted mb-0">Upload certificates as PDF or image (max 10 MB).</p>}
          </section>
        </div>

        <form className="card card-pad" onSubmit={save}>
          {error && <div className="alert alert-error mb-2">{error}</div>}
          <h2>Personal details</h2>
          <div className="form-grid">
            <div className="field"><label htmlFor="p-name">Full name</label><input id="p-name" className="input" required minLength={2} value={form.name} onChange={set("name")} /></div>
            <div className="field"><label htmlFor="p-college">College</label><input id="p-college" className="input" value={form.college} onChange={set("college")} /></div>
            <div className="field"><label htmlFor="p-dept">Department</label><input id="p-dept" className="input" value={form.department} onChange={set("department")} /></div>
            <div className="field"><label htmlFor="p-year">Year of study</label>
              <select id="p-year" className="select" value={form.yearOfStudy} onChange={set("yearOfStudy")}>
                <option value="">Not set</option>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
            <div className="field"><label htmlFor="p-reg">Registration number</label><input id="p-reg" className="input" value={form.registrationNumber} onChange={set("registrationNumber")} /><span className="field-hint">Private unless you enable it in Settings.</span></div>
            <div className="field"><label htmlFor="p-level">Overall experience</label>
              <select id="p-level" className="select" value={form.experienceLevel} onChange={set("experienceLevel")}>
                <option value="">Not set</option>{["beginner", "intermediate", "advanced", "expert"].map((l) => <option key={l} value={l}>{l[0].toUpperCase() + l.slice(1)}</option>)}
              </select>
            </div>
            <div className="field span-2"><label htmlFor="p-bio">Bio</label><textarea id="p-bio" className="textarea" maxLength={600} value={form.bio} onChange={set("bio")} placeholder="What do you enjoy teaching or learning?" /><span className="field-hint">{form.bio.length}/600</span></div>
            <div className="field"><label htmlFor="p-avail">Availability</label><input id="p-avail" className="input" maxLength={160} value={form.availability} onChange={set("availability")} placeholder="e.g. Weekday evenings" /></div>
            <div className="field"><label htmlFor="p-pref">Learning preferences</label><input id="p-pref" className="input" maxLength={300} value={form.learningPreferences} onChange={set("learningPreferences")} placeholder="e.g. Hands-on, video calls" /></div>
          </div>
          <h2 className="mt-2">Links</h2>
          <div className="form-grid">
            <div className="field"><label htmlFor="p-gh">GitHub</label><input id="p-gh" type="url" className="input" placeholder="https://github.com/you" value={form.links.github} onChange={setLink("github")} /></div>
            <div className="field"><label htmlFor="p-li">LinkedIn</label><input id="p-li" type="url" className="input" placeholder="https://linkedin.com/in/you" value={form.links.linkedin} onChange={setLink("linkedin")} /></div>
            <div className="field span-2"><label htmlFor="p-pf">Portfolio</label><input id="p-pf" type="url" className="input" placeholder="https://you.dev" value={form.links.portfolio} onChange={setLink("portfolio")} /></div>
          </div>
          <h2 className="mt-2">Achievements</h2>
          <div className="row mb-2">
            <input className="input" value={achievement} maxLength={160} onChange={(e) => setAchievement(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addAchievement())} placeholder="e.g. Smart India Hackathon finalist" aria-label="New achievement" />
            <button type="button" className="btn btn-outline" onClick={addAchievement}><Plus /> Add</button>
          </div>
          <div className="chips mb-3">
            {form.achievements.map((a) => (
              <span key={a} className="chip">{a}<button type="button" aria-label={`Remove ${a}`} onClick={() => setForm((f) => ({ ...f, achievements: f.achievements.filter((x) => x !== a) }))} style={{ border: 0, background: "none", cursor: "pointer", padding: 0, display: "flex" }}><X size={14} /></button></span>
            ))}
          </div>
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="btn btn-outline" onClick={() => setForm(toForm(user))}>Reset</button>
            <button className="btn btn-primary" disabled={saving}>{saving ? <Spinner small /> : "Save changes"}</button>
          </div>
        </form>
      </div>
      {certOpen && <CertificateModal onClose={() => setCertOpen(false)} onSaved={setUser} />}
    </>
  );
}

function CertificateModal({ onClose, onSaved }) {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!file) return toast.error("Choose a file.");
    setBusy(true);
    try {
      const r = await userService.addCertificate(file, title, issuer);
      onSaved(r.user);
      toast.success("Certificate added");
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Add certificate" onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="cert-form" disabled={busy}>{busy ? <Spinner small /> : "Upload"}</button></>}>
      <form id="cert-form" onSubmit={submit}>
        <div className="field"><label htmlFor="c-title">Title</label><input id="c-title" className="input" required minLength={2} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="field"><label htmlFor="c-issuer">Issuer</label><input id="c-issuer" className="input" value={issuer} onChange={(e) => setIssuer(e.target.value)} placeholder="e.g. Coursera, NPTEL" /></div>
        <div className="field mb-0"><label htmlFor="c-file">File (PDF or image, max 10 MB)</label><input id="c-file" type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} /></div>
      </form>
    </Modal>
  );
}
