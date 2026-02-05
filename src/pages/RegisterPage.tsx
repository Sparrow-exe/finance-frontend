// finance-frontend/src/pages/RegisterPage.tsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register, error, status, clearMessages } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [clientError, setClientError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    setClientError("");

    if (!email.trim() || !password) {
      setClientError("Email and password are required.");
      return;
    }

    if (password.length < 10) {
      setClientError("Password must be at least 10 characters.");
      return;
    }

    try {
      await register(email.trim(), password, name.trim() || undefined);
      navigate("/", { replace: true });
    } catch {
      // AuthContext sets error + toast
    }
  }

  return (
    <div className="page">
      <div className="container stack">
        <header className="stack" style={{ gap: 6 }}>
          <h1>Create account</h1>
          <div className="muted">Backend: {import.meta.env.VITE_API_BASE_URL}</div>
        </header>

        <div className="card stack">
          <form onSubmit={onSubmit} className="stack">
            <label>
              Name (optional)
              <input
                value={name}
                autoComplete="name"
                onChange={(e) => setName(e.target.value)}
                placeholder="Sparrow"
              />
            </label>

            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 10 characters"
              />
            </label>

            <button className="primary" type="submit" disabled={!!status}>
              {status ? "Creating..." : "Create account"}
            </button>
          </form>

          <div className="row space">
            <div className="muted">Already have an account?</div>
            <Link to="/login">Sign in</Link>
          </div>

          {(status || error || clientError) && (
            <div>
              {status && (
                <div className="status">
                  <strong>Status:</strong> {status}
                </div>
              )}
              {(error || clientError) && (
                <div className="error">
                  <strong>Error:</strong> {error || clientError}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
