// finance-frontend/src/layout/AppLayout.tsx
import { useAuth } from "../context/AuthContext";
import { UserMenu } from "../components/UserMenu";
import { TopNav } from "../components/TopNav";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, refreshMe, logout } = useAuth();
  if (!user) return null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <TopNav />

        <div className="topbar-right">
          <div className="user-info">
            <div className="user-name">{user.name ?? "Finance"}</div>
            <div className="user-email">{user.email}</div>
          </div>
          <UserMenu user={user} onMe={refreshMe} onLogout={logout} />
        </div>
      </header>

      <main className="app-content">{children}</main>
    </div>
  );
}
