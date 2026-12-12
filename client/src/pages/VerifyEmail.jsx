import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthShell from "./AuthShell";
import { Spinner } from "../components/States";
import { authService } from "../services";
import { errorMessage } from "../api";
import { useAuth } from "../context/AuthContext";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const { user, refreshUser } = useAuth();
  const [state, setState] = useState({ loading: true });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const token = params.get("token");
    if (!token) return setState({ error: "This verification link is incomplete." });
    authService
      .verifyEmail(token)
      .then((r) => {
        setState({ message: r.message });
        refreshUser();
      })
      .catch((e) => setState({ error: errorMessage(e) }));
  }, [params, refreshUser]);

  return (
    <AuthShell title="Email verification">
      {state.loading && <Spinner />}
      {state.message && <div className="alert alert-success mb-2">{state.message}</div>}
      {state.error && <div className="alert alert-error mb-2">{state.error} You can request a new link after logging in.</div>}
      {!state.loading && <Link to={user ? "/dashboard" : "/login"} className="btn btn-primary btn-block">{user ? "Go to dashboard" : "Log in"}</Link>}
    </AuthShell>
  );
}
