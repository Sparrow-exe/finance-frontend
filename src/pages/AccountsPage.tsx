// finance-frontend/src/pages/AccountsPage.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { createAccount, listAccounts, type Account } from "../lib/accounts";
import { PageHeader } from "../components/PageHeader";


const TYPES: Account["type"][] = ["checking", "savings", "credit", "loan", "cash", "investment"];

export function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [type, setType] = useState<Account["type"]>("checking");
  const [currency, setCurrency] = useState("USD");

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

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setCreating(true);
    setError("");
    try {
      await createAccount({
        name: name.trim(),
        institution: institution.trim() ? institution.trim() : null,
        type,
        currency: currency.trim() ? currency.trim().toUpperCase() : "USD",
      });

      setName("");
      setInstitution("");
      setType("checking");
      setCurrency("USD");
      await refresh();
    } catch (e: any) {
      setError(e.message || "Failed to create account");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="stack">
        <PageHeader
        title="Accounts"
        subtitle="Your master list of financial accounts."
        right={
            <button onClick={refresh} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
            </button>
        }
        />

      <div className="row space">
        <div>
          <h2 style={{ margin: 0 }}>Accounts</h2>
          <div className="muted" style={{ fontSize: 13 }}>
            Your master list of financial accounts.
          </div>
        </div>

        <button onClick={refresh} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="card">
          <div className="error">
            <strong>Error:</strong> {error}
          </div>
        </div>
      )}

      <div className="card stack">
        <h3 style={{ margin: 0 }}>Add account</h3>

        <form onSubmit={onCreate} className="stack">
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Regions Checking" />
          </label>

          <label>
            Institution (optional)
            <input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Regions" />
          </label>

          <div className="row" style={{ gap: 12 }}>
            <label style={{ flex: 1 }}>
              Type
              <select
                value={type}
                onChange={(e) => setType(e.target.value as Account["type"])}
                className="select"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ width: 120 }}>
              Currency
              <input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="USD" />
            </label>
          </div>

          <button className="primary" type="submit" disabled={creating || !name.trim()}>
            {creating ? "Creating..." : "Create account"}
          </button>
        </form>
      </div>

      <div className="card stack">
        <h3 style={{ margin: 0 }}>All accounts</h3>

        {accounts.length === 0 ? (
          <div className="muted">None yet.</div>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {accounts.map((a) => (
              <Link key={a.accountKey} to={`/accounts/${a.accountKey}`} className="list-row-link">
                <div style={{ fontWeight: 800 }}>{a.name}</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {(a.institution ?? "—")} • {a.type} • {a.currency} • {a.isActive ? "Active" : "Inactive"}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
