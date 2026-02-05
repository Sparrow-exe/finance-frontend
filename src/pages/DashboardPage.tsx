// finance-frontend/src/pages/DashboardPage.tsx
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../lib/api";
import { Link } from "react-router-dom";

export function DashboardPage() {
  const { user, refreshMe, logout } = useAuth();
  const [message, setMessage] = useState("");

  async function pingServer() {
    try {
      setMessage("Pinging server...");
      const res = await apiFetch<{ status: string }>("/", { method: "GET" });
      setMessage(`Server OK: ${res.status}`);
    } catch (e: any) {
      setMessage(e.message || "Ping failed");
    }
  }

  async function handleRefreshProfile() {
    try {
      setMessage("Refreshing profile...");
      await refreshMe();
      setMessage("Profile refreshed");
    } catch (e: any) {
      setMessage(e.message || "Refresh failed");
    }
  }

  if (!user) return null;

  return (
    <div className="page">
      <div className="container stack">
        <header className="row space">
          <div className="stack" style={{ gap: 6 }}>
            <h1>Dashboard</h1>
            <div className="muted">Backend: {import.meta.env.VITE_API_BASE_URL}</div>
          </div>

          <div className="row">
            <Link to="/accounts">Accounts</Link>
            <Link to="/categories">Categories</Link>
            <Link to="/rules">Rules</Link>
            <Link to="/import">Import</Link>
            <Link to="/transactions">Transactions</Link>
            <button onClick={logout}>Logout</button>
          </div>
        </header>

        <div className="card stack">
          <div>
            <strong>Signed in as</strong>
          </div>

          <div className="stack" style={{ gap: 6 }}>
            <div>
              <span className="muted">Email:</span> {user.email}
            </div>
            <div>
              <span className="muted">Name:</span> {user.name ?? "(none)"}
            </div>
          </div>

          <div className="row" style={{ flexWrap: "wrap" }}>
            <button onClick={handleRefreshProfile}>Refresh profile</button>
            <button onClick={pingServer}>Ping server</button>
          </div>

          {message && <div className="status">{message}</div>}
        </div>
      </div>
    </div>
  );
}
