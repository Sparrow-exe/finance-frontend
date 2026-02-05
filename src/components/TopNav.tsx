import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function NavItem(props: { to: string; label: string }) {
  return (
    <NavLink
      to={props.to}
      className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
      end={props.to === "/"}
    >
      {props.label}
    </NavLink>
  );
}

export function TopNav() {
  const { user, logout } = useAuth();

  return (
    <header className="topnav">
      <div className="topnav-inner">
        <div className="brand">
          <NavLink to="/" className="brand-link">
            Finance
          </NavLink>
        </div>

        <nav className="nav">
          <NavItem to="/" label="Dashboard" />
          <NavItem to="/transactions" label="Transactions" />
          <NavItem to="/accounts" label="Accounts" />
          <NavItem to="/categories" label="Categories" />
          <NavItem to="/rules" label="Rules" />
          <NavItem to="/import" label="Import" />
        </nav>

        <div className="nav-right">
          {user ? <div className="muted" style={{ fontSize: 12 }}>{user.email}</div> : null}
          <button onClick={logout}>Logout</button>
        </div>
      </div>
    </header>
  );
}

