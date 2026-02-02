// finance-frontend/src/components/TopNav.tsx
import { useState } from "react";
import { NavLink } from "react-router-dom";

const navLinks = [
  { to: "/", label: "Dashboard", icon: "📊" },
  { to: "/accounts", label: "Accounts", icon: "💳" },
  { to: "/rules", label: "Rules", icon: "⚙️" },
  { to: "/import", label: "Import", icon: "📥" },
];

export function TopNav() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <nav className="topnav">
      <div className="topnav-brand">
        <div className="topnav-title">Finance</div>
        <div className="topnav-subtitle">Personal backend</div>
      </div>

      {/* Desktop navigation */}
      <div className="topnav-links">
        {navLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              "topnav-link" + (isActive ? " active" : "")
            }
            end={link.to === "/"}
          >
            <span className="topnav-link-icon">{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </div>

      {/* Mobile hamburger menu */}
      <button
        className="topnav-hamburger"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label="Toggle menu"
      >
        {isMenuOpen ? "✕" : "☰"}
      </button>

      {/* Mobile menu dropdown */}
      {isMenuOpen && (
        <div className="topnav-mobile-menu">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                "topnav-mobile-link" + (isActive ? " active" : "")
              }
              end={link.to === "/"}
              onClick={() => setIsMenuOpen(false)}
            >
              <span className="topnav-link-icon">{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </div>
      )}
    </nav>
  );
}
