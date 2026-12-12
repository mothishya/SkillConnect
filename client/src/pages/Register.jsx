import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { Building2, GraduationCap, Mail, User } from "lucide-react";
import AuthShell from "./AuthShell";
import PasswordInput from "../components/PasswordInput";
import { Spinner } from "../components/States";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../api";

export default function Register() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async ({ confirm: _confirm, ...body }) => {
    setError("");
    try {
      const data = await signUp(body);
      if (data.requiresVerification) setDone(data.message);
      else navigate("/skills?welcome=1", { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  if (done) {
    return (
      <AuthShell title="Check your inbox" subtitle={done}>
        <Link to="/login" className="btn btn-primary btn-block">Back to login</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" subtitle="It takes a minute. You can add skills right after.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {error && <div className="alert alert-error mb-2" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="name">Full name</label>
          <div className="input-icon"><User aria-hidden="true" />
            <input id="name" autoComplete="name" className={`input ${errors.name ? "has-error" : ""}`} {...register("name", { required: "Name is required", minLength: { value: 2, message: "Name is too short" } })} />
          </div>
          {errors.name && <span className="field-error">{errors.name.message}</span>}
        </div>
        <div className="field">
          <label htmlFor="email">College email</label>
          <div className="input-icon"><Mail aria-hidden="true" />
            <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? "has-error" : ""}`} {...register("email", { required: "Email is required", pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email" } })} />
          </div>
          {errors.email && <span className="field-error">{errors.email.message}</span>}
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="college">College</label>
            <div className="input-icon"><Building2 aria-hidden="true" /><input id="college" className="input" {...register("college")} /></div>
          </div>
          <div className="field">
            <label htmlFor="department">Department</label>
            <div className="input-icon"><GraduationCap aria-hidden="true" /><input id="department" className="input" {...register("department")} /></div>
          </div>
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" autoComplete="new-password" hasError={!!errors.password}
            {...register("password", { required: "Password is required", minLength: { value: 8, message: "At least 8 characters" }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || "Use letters and at least one number" })} />
          {errors.password ? <span className="field-error">{errors.password.message}</span> : <span className="field-hint">8+ characters with letters and a number.</span>}
        </div>
        <div className="field">
          <label htmlFor="confirm">Confirm password</label>
          <PasswordInput id="confirm" autoComplete="new-password" hasError={!!errors.confirm} {...register("confirm", { validate: (v) => v === watch("password") || "Passwords don't match" })} />
          {errors.confirm && <span className="field-error">{errors.confirm.message}</span>}
        </div>
        <button className="btn btn-primary btn-lg btn-block" disabled={isSubmitting}>{isSubmitting ? <Spinner small /> : "Create account"}</button>
      </form>
      <p className="muted mt-3 mb-0">Already registered? <Link to="/login">Log in</Link></p>
    </AuthShell>
  );
}
