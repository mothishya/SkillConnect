import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthShell from "./AuthShell";
import PasswordInput from "../components/PasswordInput";
import { authService } from "../services";
import { errorMessage } from "../api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const toast = useToast();
  const { setUser } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return setError("Passwords don't match.");
    setBusy(true);
    setError("");
    try {
      const r = await authService.resetPassword(token, password);
      setUser(null);
      toast.success(r.message);
      navigate("/login", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <AuthShell title="Link incomplete" subtitle="This reset link is missing its token. Request a new one.">
        <Link to="/forgot-password" className="btn btn-primary btn-block">Request a new link</Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Choose a new password" subtitle="Use at least 8 characters with letters and a number.">
      <form onSubmit={submit}>
        {error && <div className="alert alert-error mb-2">{error}</div>}
        <div className="field"><label htmlFor="pw">New password</label><PasswordInput id="pw" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <div className="field"><label htmlFor="pw2">Confirm password</label><PasswordInput id="pw2" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>Update password</button>
      </form>
    </AuthShell>
  );
}
