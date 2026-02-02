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

  return (
    <div className="stack">
        <PageHeader
        title={account ? account.name : "Account"}
        subtitle="Accounts / Detail"
        right={<Link to="/accounts" className="inline-link">Back</Link>}
        />

      <div className="row space">
        <div>
          <h2 style={{ margin: 0 }}>Account</h2>
          <div className="muted" style={{ fontSize: 13 }}>
            <Link to="/accounts" className="inline-link">← Back to accounts</Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="error">
            <strong>Error:</strong> {error}
          </div>
        </div>
      )}

      <div className="card stack">
        <h3 style={{ margin: 0 }}>Details</h3>
        <pre>{JSON.stringify(account, null, 2)}</pre>
      </div>

      <div className="card stack">
        <h3 style={{ margin: 0 }}>Coming next</h3>
        <div className="muted">
          Transactions list, running balance, imports, transfer matches, exceptions.
        </div>
      </div>
    </div>
  );
}
