// finance-frontend/src/pages/AuthPage.tsx
import { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

type Mode = "login" | "register";

export function AuthPage() {
  const { login, register, error, status, clearMessages } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  function validateForm(): boolean {
    const errors: Record<string, string> = {};

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      errors.email = "Email is required";
    } else if (!emailRegex.test(email)) {
      errors.email = "Please enter a valid email address";
    }

    // Password validation
    if (!password) {
      errors.password = "Password is required";
    } else if (mode === "register" && password.length < 10) {
      errors.password = "Password must be at least 10 characters";
    }

    // Name validation (only for register)
    if (mode === "register" && !name.trim()) {
      errors.name = "Name is required";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    setValidationErrors({});

    // Client-side validation
    if (!validateForm()) {
      toast.error("Please fix the validation errors");
      return;
    }

    try {
      if (mode === "login") await login(email, password);
      else await register(email, password, name);
    } catch (e: any) {
      // errors are already set in provider, but keep this for safety
      console.error(e);
    }
  }

  return (
    
    <div className="stack">
      <div className="card">AUTH PAGE UPDATED</div>

      <header className="row space">
        <div>
          <h1>Finance</h1>
          <div className="muted">Backend: {import.meta.env.VITE_API_BASE_URL}</div>
        </div>

        <div className="row">
          <button
            onClick={() => {
              setMode("login");
              clearMessages();
            }}
            disabled={mode === "login"}
          >
            Login
          </button>
          <button
            onClick={() => {
              setMode("register");
              clearMessages();
            }}
            disabled={mode === "register"}
          >
            Register
          </button>
        </div>
      </header>

      <div className="card stack">
        <h3>{mode === "login" ? "Sign in" : "Create account"}</h3>

        <form onSubmit={onSubmit} className="stack">
          {mode === "register" && (
            <label>
              Name
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setValidationErrors(prev => ({ ...prev, name: "" }));
                }}
                className={validationErrors.name ? "error-input" : ""}
              />
              {validationErrors.name && (
                <span className="error-text">{validationErrors.name}</span>
              )}
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setValidationErrors(prev => ({ ...prev, email: "" }));
              }}
              className={validationErrors.email ? "error-input" : ""}
            />
            {validationErrors.email && (
              <span className="error-text">{validationErrors.email}</span>
            )}
          </label>

          <label>
            Password
            <input
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setValidationErrors(prev => ({ ...prev, password: "" }));
              }}
              type="password"
              className={validationErrors.password ? "error-input" : ""}
            />
            {validationErrors.password && (
              <span className="error-text">{validationErrors.password}</span>
            )}
            {mode === "register" && (
              <span className="muted" style={{ fontSize: "0.85rem", marginTop: "4px" }}>
                Must be at least 10 characters
              </span>
            )}
          </label>

          <button className="primary" type="submit" disabled={!!status}>
            {mode === "login" ? "Login" : "Create account"}
          </button>
        </form>

        {(status || error) && (
          <div>
            {status && (
              <div className="status">
                <strong>Status:</strong> {status}
              </div>
            )}
            {error && (
              <div className="error">
                <strong>Error:</strong> {error}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
