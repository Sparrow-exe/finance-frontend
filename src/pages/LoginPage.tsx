// finance-frontend/src/pages/LoginPage.tsx
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type LocationState = {
  from?: { pathname?: string };
};

export function LoginPage() {
  const { login, error, status, clearMessages } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as LocationState | null)?.from?.pathname ?? "/";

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

    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch {
      // AuthContext sets error + toast
    }
  }

  return (
    <div className="page">
      <div className="container stack">
        <header className="stack" style={{ gap: 6 }}>
          <h1>Sign in</h1>
          <div className="muted">Backend: {import.meta.env.VITE_API_BASE_URL}</div>
        </header>

        <div className="card stack">
          <form onSubmit={onSubmit} className="stack">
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
              />
            </label>

            <button className="primary" type="submit" disabled={!!status}>
              {status ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="row space">
            <div className="muted">New here?</div>
            <Link to="/register">Create an account</Link>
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
