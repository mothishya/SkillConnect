import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail } from "lucide-react";
import AuthShell from "./AuthShell";
import PasswordInput from "../components/PasswordInput";
import { Spinner } from "../components/States";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../api";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async ({ email, password }) => {
    setError("");
    try {
      const user = await login(email, password);
      const admin = ["admin", "superadmin"].includes(user.role);
      navigate(location.state?.from || (admin ? "/admin" : "/dashboard"), { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to continue learning with your peers.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {error && <div className="alert alert-error mb-2" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="email">Email</label>
          <div className="input-icon">
            <Mail aria-hidden="true" />
            <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? "has-error" : ""}`} {...register("email", { required: "Email is required" })} />
          </div>
          {errors.email && <span className="field-error">{errors.email.message}</span>}
        </div>
        <div className="field">
          <div className="row-between">
            <label htmlFor="password">Password</label>
            <Link to="/forgot-password" className="small">Forgot password?</Link>
          </div>
          <PasswordInput id="password" autoComplete="current-password" hasError={!!errors.password} {...register("password", { required: "Password is required" })} />
          {errors.password && <span className="field-error">{errors.password.message}</span>}
        </div>
        <button className="btn btn-primary btn-lg btn-block" disabled={isSubmitting}>
          {isSubmitting ? <Spinner small /> : "Log in"}
        </button>
      </form>
      <p className="muted mt-3 mb-0">New to SkillConnect? <Link to="/register">Create an account</Link></p>
    </AuthShell>
  );
}
