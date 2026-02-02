// finance-frontend/src/pages/AccountDetailPage.tsx
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../lib/api";
import type { Account } from "../lib/accounts";
import { PageHeader } from "../components/PageHeader";


export function AccountDetailPage() {
  const { accountKey } = useParams<{ accountKey: string }>();
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accountKey) return;

    (async () => {
      try {
        setError("");
        const res = await apiFetch<{ account: Account }>(`/api/accounts/${accountKey}`, {
          method: "GET",
        });
        setAccount(res.account);
      } catch (e: any) {
        setError(e.message || "Failed to load account");
      }
    })();
  }, [accountKey]);

  if (!account && !error) {
    return (
      <div className="stack">
        <PageHeader title="Loading..." subtitle="Accounts / Detail" />
        <div className="card">
          <div className="muted">Loading account details...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="stack">
        <PageHeader title="Error" subtitle="Accounts / Detail" right={<Link to="/accounts">← Back</Link>} />
        <div className="card">
          <div className="error">
            <strong>Error:</strong> {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <PageHeader
        title={account?.name || "Account"}
        subtitle="Accounts / Detail"
        right={<Link to="/accounts">← Back to Accounts</Link>}
      />

      <div className="card stack">
        <div className="row space" style={{ alignItems: "flex-start" }}>
          <div>
            <h3>Account Information</h3>
          </div>
          <div className="row">
            <span className={`badge ${account?.isActive ? "badge-success" : "badge-inactive"}`}>
              {account?.isActive ? "Active" : "Inactive"}
            </span>
          </div>
        </div>

        <div className="stack" style={{ gap: "16px" }}>
          <div className="detail-row">
            <span className="detail-label">Account Name</span>
            <span className="detail-value">{account?.name}</span>
          </div>

          {account?.institution && (
            <div className="detail-row">
              <span className="detail-label">Institution</span>
              <span className="detail-value">{account.institution}</span>
            </div>
          )}

          <div className="detail-row">
            <span className="detail-label">Account Type</span>
            <span className="detail-value" style={{ textTransform: "capitalize" }}>
              {account?.type}
            </span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Currency</span>
            <span className="detail-value">{account?.currency}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Starting Balance</span>
            <span className="detail-value">
              {account?.currency} {account?.startingBalance?.toLocaleString() || "0.00"}
            </span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Current Balance</span>
            <span className="detail-value" style={{ fontWeight: 600, fontSize: "1.1em" }}>
              {account?.currency} {account?.currentBalance?.toLocaleString() || "0.00"}
            </span>
          </div>

          {account?.openedAt && (
            <div className="detail-row">
              <span className="detail-label">Opened Date</span>
              <span className="detail-value">
                {new Date(account.openedAt).toLocaleDateString()}
              </span>
            </div>
          )}

          <div className="detail-row">
            <span className="detail-label">Created</span>
            <span className="detail-value">
              {account?.createdAt ? new Date(account.createdAt).toLocaleString() : "N/A"}
            </span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Last Updated</span>
            <span className="detail-value">
              {account?.updatedAt ? new Date(account.updatedAt).toLocaleString() : "N/A"}
            </span>
          </div>

          {account?.notes && (
            <div className="detail-row" style={{ flexDirection: "column", alignItems: "flex-start", gap: "8px" }}>
              <span className="detail-label">Notes</span>
              <span className="detail-value" style={{ whiteSpace: "pre-wrap" }}>
                {account.notes}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="card stack">
        <h3>Transactions</h3>
        <div className="muted" style={{ textAlign: "center", padding: "32px 0" }}>
          Transaction history coming soon. This will show all transactions for this account.
        </div>
      </div>

      <div className="card stack">
        <h3>Quick Stats</h3>
        <div className="muted" style={{ textAlign: "center", padding: "32px 0" }}>
          Account statistics coming soon: Total transactions, spending trends, category breakdown.
        </div>
      </div>
    </div>
  );
}
