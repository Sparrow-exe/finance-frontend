// finance-frontend/src/components/Sidebar.tsx
import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/accounts", label: "Accounts" },
  { to: "/rules", label: "Rules" },
  { to: "/import", label: "Import" },
];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-title">Finance</div>
        <div className="sidebar-subtitle">Personal backend</div>
      </div>

      <nav className="sidebar-nav">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              "sidebar-link" + (isActive ? " active" : "")
            }
            end={l.to === "/"}
          >
            {l.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot muted">
        Backend: {import.meta.env.VITE_API_BASE_URL}
      </div>
    </aside>
  );
}
