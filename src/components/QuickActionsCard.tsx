// finance-frontend/src/components/QuickActionsCard.tsx
import { useNavigate } from "react-router-dom";
import type { CardProps } from "../types/dashboard";

export function QuickActionsCard({ infoLevel }: CardProps) {
  const navigate = useNavigate();

  const actions = [
    { label: "Import CSV", route: "/import", primary: true },
    { label: "Add Rule", route: "/rules", primary: false },
    { label: "New Account", route: "/accounts", primary: false },
  ];

  // Minimal view: Just show icon buttons
  if (infoLevel === "minimal") {
    return (
      <div className="row" style={{ gap: 8, justifyContent: "center" }}>
        <button
          onClick={() => navigate("/import")}
          className="primary"
          style={{ fontSize: "0.85rem", padding: "8px 16px" }}
        >
          Import
        </button>
        <button
          onClick={() => navigate("/rules")}
          style={{ fontSize: "0.85rem", padding: "8px 16px" }}
        >
          Rules
        </button>
      </div>
    );
  }

  // Standard view: Show action buttons in a row
  if (infoLevel === "standard") {
    return (
      <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
        {actions.map((action) => (
          <button
            key={action.route}
            onClick={() => navigate(action.route)}
            className={action.primary ? "primary" : ""}
          >
            {action.label}
          </button>
        ))}
      </div>
    );
  }

  // Detailed view: Show action buttons with descriptions
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div
        className="action-item"
        onClick={() => navigate("/import")}
        style={{ cursor: "pointer", padding: 12, borderRadius: 8, border: "1px solid var(--border)" }}
      >
        <div style={{ fontWeight: 600, marginBottom: 4 }}>📥 Import CSV</div>
        <div className="muted" style={{ fontSize: "0.9rem" }}>
          Upload transaction data from your bank
        </div>
      </div>

      <div
        className="action-item"
        onClick={() => navigate("/rules")}
        style={{ cursor: "pointer", padding: 12, borderRadius: 8, border: "1px solid var(--border)" }}
      >
        <div style={{ fontWeight: 600, marginBottom: 4 }}>⚙️ Add Rule</div>
        <div className="muted" style={{ fontSize: "0.9rem" }}>
          Create automatic categorization rules
        </div>
      </div>

      <div
        className="action-item"
        onClick={() => navigate("/accounts")}
        style={{ cursor: "pointer", padding: 12, borderRadius: 8, border: "1px solid var(--border)" }}
      >
        <div style={{ fontWeight: 600, marginBottom: 4 }}>➕ New Account</div>
        <div className="muted" style={{ fontSize: "0.9rem" }}>
          Add a new financial account to track
        </div>
      </div>
    </div>
  );
}
