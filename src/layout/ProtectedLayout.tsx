// finance-frontend/src/layout/ProtectedLayout.tsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { TopNav } from "../components/TopNav";

export function ProtectedLayout() {
  const { isAuthed, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="page">
        <div className="container stack">
          <div className="card">
            <div className="muted">Loading...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthed) return <Navigate to="/login" replace state={{ from: location }} />;

  return (
    <div className="app">
      <TopNav />
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
