import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import AuthShell from "./AuthShell";
import { authService } from "../services";
import { errorMessage } from "../api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ busy: false, msg: "", error: "", note: "" });

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true });
    try {
      const r = await authService.forgotPassword(email);
      setState({ msg: r.message, note: r.emailConfigured ? "" : "Email delivery isn't configured on this server yet, so the reset link was written to the server log." });
    } catch (err) {
      setState({ error: errorMessage(err) });
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your account email and we'll send you a reset link valid for 30 minutes.">
      {state.msg ? (
        <>
          <div className="alert alert-success mb-2">{state.msg}</div>
          {state.note && <div className="alert alert-warning mb-2">{state.note}</div>}
          <Link to="/login" className="btn btn-outline btn-block">Back to login</Link>
        </>
      ) : (
        <form onSubmit={submit}>
          {state.error && <div className="alert alert-error mb-2">{state.error}</div>}
          <div className="field">
            <label htmlFor="email">Email</label>
            <div className="input-icon"><Mail aria-hidden="true" /><input id="email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          </div>
          <button className="btn btn-primary btn-lg btn-block" disabled={state.busy}>Send reset link</button>
          <p className="muted mt-3 mb-0"><Link to="/login">Back to login</Link></p>
        </form>
      )}
    </AuthShell>
  );
}
