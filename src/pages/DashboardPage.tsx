// finance-frontend/src/pages/DashboardPage.tsx
import { useAuth } from "../context/AuthContext";
import { AccountsPreviewCard } from "../components/AccountsPreviewCard";
import { PageHeader } from "../components/PageHeader";


export function DashboardPage() {
  const { error, status } = useAuth();

  return (
    <div className="stack">
      <PageHeader
        title="Dashboard"
        subtitle="Your overview and alerts."
      />

      {error && (
        <div className="card">
          <div className="error">
            <strong>Error:</strong> {error}
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="card stack">
          <h3>Overview</h3>
          <div className="muted">
            This is your dashboard shell. Next we’ll plug in balances, recent
            transactions, and alerts.
          </div>

          <div className="row space">
            <div>
              <div style={{ fontSize: 12 }} className="muted">Net worth</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>$—</div>
            </div>
            <div>
              <div style={{ fontSize: 12 }} className="muted">This month</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>$—</div>
            </div>
            <div>
              <div style={{ fontSize: 12 }} className="muted">Cash</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>$—</div>
            </div>
          </div>
        </div>

        <AccountsPreviewCard />

        <div className="card stack" style={{ gridColumn: "1 / -1" }}>
          <h3>Quick actions</h3>
          <div className="muted">These will become navigation links later.</div>
          <button className="primary">Import CSV</button>
          <button>Add rule</button>
          {status && <div className="status">{status}</div>}
        </div>
      </div>
    </div>
  );
}
