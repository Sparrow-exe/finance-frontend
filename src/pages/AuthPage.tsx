// finance-frontend/src/pages/AuthPage.tsx
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

type Mode = "login" | "register";

export function AuthPage() {
  const { login, register, error, status, clearMessages } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();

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
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
          )}

          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>

          <label>
            Password
            <input
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              type="password"
            />
          </label>

          <button className="primary" type="submit">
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
