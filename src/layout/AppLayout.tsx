// finance-frontend/src/layout/AppLayout.tsx
import { useAuth } from "../context/AuthContext";
import { UserMenu } from "../components/UserMenu";
import { Sidebar } from "../components/Sidebar";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, refreshMe, logout } = useAuth();
  if (!user) return null;

  return (
    <div className="app-shell">
      <Sidebar />

      <div className="app-main">
        <header className="topbar">
          <div className="brand">
            <div className="brand-title" style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>
              {user.name ?? "Finance"}
            </div>
            <div className="brand-subtitle">
              Signed in as {user.email}
            </div>
          </div>

          <UserMenu user={user} onMe={refreshMe} onLogout={logout} />
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
