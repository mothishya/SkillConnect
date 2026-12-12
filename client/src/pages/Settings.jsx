import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, Bell, KeyRound, LogOut, Mail, Shield, User } from "lucide-react";
import { authService, userService } from "../services";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import PasswordInput from "../components/PasswordInput";
import { Spinner } from "../components/States";

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="checkbox row-between" style={{ padding: "10px 0", borderBottom: "1px solid var(--line-2)" }}>
      <span><span style={{ fontWeight: 600 }}>{label}</span>{hint && <span className="small muted" style={{ display: "block" }}>{hint}</span>}</span>
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const s = user.settings || {};
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwBusy, setPwBusy] = useState(false);

  const save = async (patch) => {
    try {
      const r = await userService.settings(patch);
      setUser(r.user);
      toast.success("Settings saved");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error("New passwords don't match.");
    setPwBusy(true);
    try {
      const r = await authService.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success(r.message);
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPwBusy(false);
    }
  };

  const deletion = async () => {
    try {
      if (user.deletionRequestedAt) {
        const r = await userService.cancelDeletion();
        setUser(r.user);
        toast.success(r.message);
      } else if (window.confirm("Request permanent deletion of your account? An admin will process it. You can withdraw until then.")) {
        const r = await userService.requestDeletion();
        setUser(r.user);
        toast.success(r.message);
      }
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <div className="page-head"><div><h1>Settings</h1><p>Privacy, notifications and account security.</p></div><Link to="/profile" className="btn btn-outline"><User /> Edit profile</Link></div>
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="stack" style={{ gap: 20 }}>
          <section className="card card-pad">
            <h2 className="row"><Shield size={18} /> Privacy</h2>
            <div className="field">
              <label htmlFor="vis">Profile visibility</label>
              <select id="vis" className="select" value={s.profileVisibility} onChange={(e) => save({ profileVisibility: e.target.value })}>
                <option value="public">Public — any student can find and view me</option>
                <option value="connections">Connections only — others see name and college</option>
                <option value="private">Private — hidden from search</option>
              </select>
            </div>
            <Toggle label="Show my email" hint="Visible on your profile to students who can view it" checked={s.showEmail} onChange={(v) => save({ showEmail: v })} />
            <Toggle label="Show my registration number" checked={s.showRegistrationNumber} onChange={(v) => save({ showRegistrationNumber: v })} />
          </section>
          <section className="card card-pad">
            <h2 className="row"><Bell size={18} /> In-app notifications</h2>
            {[["connections", "Connection requests"], ["messages", "New messages"], ["sessions", "Sessions & reminders"], ["reviews", "Reviews"]].map(([k, l]) => (
              <Toggle key={k} label={l} checked={s.notifications?.[k]} onChange={(v) => save({ notifications: { [k]: v } })} />
            ))}
          </section>
          <section className="card card-pad">
            <h2 className="row"><Mail size={18} /> Email notifications</h2>
            <Toggle label="Session requests, changes and reminders" checked={s.email?.sessions} onChange={(v) => save({ email: { sessions: v } })} />
            <Toggle label="Connection requests" checked={s.email?.connections} onChange={(v) => save({ email: { connections: v } })} />
          </section>
        </div>
        <div className="stack" style={{ gap: 20 }}>
          <form className="card card-pad" onSubmit={changePassword}>
            <h2 className="row"><KeyRound size={18} /> Change password</h2>
            <div className="field"><label htmlFor="cur">Current password</label><PasswordInput id="cur" autoComplete="current-password" required value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} /></div>
            <div className="field"><label htmlFor="new">New password</label><PasswordInput id="new" autoComplete="new-password" required minLength={8} value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} /></div>
            <div className="field"><label htmlFor="conf">Confirm new password</label><PasswordInput id="conf" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} /></div>
            <button className="btn btn-primary" disabled={pwBusy}>{pwBusy ? <Spinner small /> : "Update password"}</button>
            <p className="small muted mt-1 mb-0">Changing your password signs out your other devices.</p>
          </form>
          <section className="card card-pad">
            <h2>Session</h2>
            <button className="btn btn-outline" onClick={async () => { await logout(); navigate("/login"); }}><LogOut /> Log out</button>
          </section>
          <section className="card card-pad" style={{ borderColor: "#f4c7c2" }}>
            <h2 className="row" style={{ color: "var(--danger)" }}><AlertTriangle size={18} /> Danger zone</h2>
            {user.deletionRequestedAt ? (
              <p className="small">Deletion requested on {new Date(user.deletionRequestedAt).toLocaleDateString()}. An admin will process it.</p>
            ) : (
              <p className="small muted">Deleting your account removes your profile, skills, connections and resources.</p>
            )}
            <button className={`btn ${user.deletionRequestedAt ? "btn-outline" : "btn-danger"}`} onClick={deletion}>{user.deletionRequestedAt ? "Withdraw deletion request" : "Request account deletion"}</button>
          </section>
        </div>
      </div>
    </>
  );
}
