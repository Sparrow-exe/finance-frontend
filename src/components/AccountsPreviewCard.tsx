// finance-frontend/src/components/AccountsPreviewCard.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listAccounts, type Account } from "../lib/accounts";

export function AccountsPreviewCard() {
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

  const preview = accounts.slice(0, 5);

  return (
    <div className="card stack">
      <div className="row space">
        <Link to="/accounts" className="card-title-link">
          Accounts
        </Link>

        <button onClick={refresh} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="error">
          <strong>Error:</strong> {error}
        </div>
      )}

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
              <div style={{ fontWeight: 800 }}>{a.name}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                {(a.institution ?? "—")} • {a.type} • {a.currency} • {a.isActive ? "Active" : "Inactive"}
              </div>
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
