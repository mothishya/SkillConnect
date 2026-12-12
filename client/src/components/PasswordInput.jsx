import { forwardRef, useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

const PasswordInput = forwardRef(function PasswordInput({ hasError, ...props }, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-icon" style={{ position: "relative" }}>
      <Lock aria-hidden="true" />
      <input ref={ref} type={show ? "text" : "password"} className={`input ${hasError ? "has-error" : ""}`} style={{ paddingRight: 40 }} {...props} />
      <button type="button" className="password-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
});

export default PasswordInput;
