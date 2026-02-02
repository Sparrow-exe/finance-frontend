// finance-frontend/src/components/AccountsPreviewCard.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listAccounts, type Account } from "../lib/accounts";
import type { CardProps } from "../types/dashboard";

export function AccountsPreviewCard({ infoLevel }: CardProps) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const res = await listAccounts();
      setAccounts(res.accounts);
    } catch (e: any) {
      setError(e.message || "Failed to load accounts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  // Determine how many accounts to show based on info level
  const displayCount = infoLevel === "minimal" ? 3 : infoLevel === "standard" ? 5 : 10;
  const preview = accounts.slice(0, displayCount);

  // Calculate total balance for minimal view
  const totalBalance = accounts.reduce((sum, acc) => sum + (acc.currentBalance || 0), 0);
  const activeCount = accounts.filter(a => a.isActive).length;

  if (error) {
    return (
      <div className="error">
        <strong>Error:</strong> {error}
      </div>
    );
  }

  // Minimal view: Just show summary stats
  if (infoLevel === "minimal") {
    return (
      <div className="stack" style={{ gap: 16 }}>
        <div className="row space" style={{ alignItems: "center" }}>
          <button onClick={refresh} disabled={loading} style={{ fontSize: "0.85rem" }}>
            {loading ? "..." : "↻"}
          </button>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "2rem", fontWeight: 700 }}>
            {accounts.length}
          </div>
          <div className="muted" style={{ fontSize: "0.9rem", marginTop: 4 }}>
            {activeCount} active account{activeCount !== 1 ? "s" : ""}
          </div>
          <div style={{ fontSize: "1.2rem", fontWeight: 600, marginTop: 12 }}>
            ${totalBalance.toLocaleString()}
          </div>
        </div>
      </div>
    );
  }

  // Standard and Detailed views: Show account list
  return (
    <div className="stack">
      <div className="row space">
        <button onClick={refresh} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="muted">No accounts yet. Go to Accounts to create one.</div>
      ) : (
        <div className="stack" style={{ gap: 8 }}>
          {preview.map((a) => (
            <Link
              key={a.accountKey}
              to={`/accounts/${a.accountKey}`}
              className="list-row-link"
            >
              <div style={{ fontWeight: infoLevel === "detailed" ? 600 : 800 }}>{a.name}</div>
              <div className="muted" style={{ fontSize: infoLevel === "detailed" ? 13 : 12 }}>
                {(a.institution ?? "—")} • {a.type} • {a.currency} • {a.isActive ? "Active" : "Inactive"}
              </div>
              {infoLevel === "detailed" && (
                <div style={{ fontSize: 13, marginTop: 4, fontWeight: 500 }}>
                  Balance: ${a.currentBalance?.toLocaleString() || "0.00"}
                </div>
              )}
            </Link>
          ))}

          {accounts.length > preview.length && (
            <div className="muted" style={{ fontSize: 12 }}>
              +{accounts.length - preview.length} more…
            </div>
          )}
        </div>
      )}
    </div>
  );
}
