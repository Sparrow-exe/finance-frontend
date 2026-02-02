// finance-frontend/src/components/UserMenu.tsx
import { useEffect, useRef, useState } from "react";
import type { User } from "../lib/auth";

export function UserMenu({
  user,
  onMe,
  onLogout,
}: {
  user: User;
  onMe: () => void;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="dropdown" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Account menu"
      >
        {user.name ?? "Account"} ▾
      </button>

      {open && (
        <div className="dropdown-menu" role="menu">
          <div className="dropdown-meta">
            <div className="dropdown-name">{user.name ?? "Account"}</div>
            <div className="dropdown-email">{user.email}</div>
          </div>

          <button
            className="dropdown-item"
            onClick={() => {
              setOpen(false);
              onMe();
            }}
          >
            Refresh profile
          </button>

          <button
            className="dropdown-item"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
