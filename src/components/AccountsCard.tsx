// finance-frontend/src/components/AccountsCard.tsx
import { useEffect, useMemo, useState } from "react";
import { createAccount, deleteAccount, listAccounts, updateAccount, type Account } from "../lib/accounts";

function groupByType(accounts: Account[]) {
  const map = new Map<Account["type"], Account[]>();
  for (const a of accounts) {
    const arr = map.get(a.type) ?? [];
    arr.push(a);
    map.set(a.type, arr);
  }
  return map;
}

const TYPES: Account["type"][] = ["checking", "savings", "credit", "loan", "cash", "investment"];

export function AccountsCard() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // create form state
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

  const grouped = useMemo(() => groupByType(accounts), [accounts]);
  const activeCount = accounts.filter((a) => a.isActive).length;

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

      // reset form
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

  async function onToggleActive(a: Account) {
  setError("");
  try {
    await updateAccount(a.accountKey, { isActive: !a.isActive });
    await refresh();
  } catch (e: any) {
    setError(e.message || "Failed to update account");
  }
}

async function onDelete(a: Account) {
  const ok = window.confirm(`Delete "${a.name}"? This cannot be undone.`);
  if (!ok) return;

  setError("");
  try {
    await deleteAccount(a.accountKey);
    await refresh();
  } catch (e: any) {
    setError(e.message || "Failed to delete account");
  }
}


  return (
    <div className="card stack">
      <div className="row space">
        <h3 style={{ margin: 0 }}>Accounts</h3>
        <button onClick={refresh} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="muted">
        {accounts.length === 0
          ? "No accounts yet. Create one to unlock imports and reporting."
          : `${activeCount} active / ${accounts.length} total`}
      </div>

      {error && (
        <div className="error">
          <strong>Error:</strong> {error}
        </div>
      )}

      <form onSubmit={onCreate} className="card stack" style={{ padding: 14 }}>
        <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>
          Add account
        </div>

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
              style={{
                width: "100%",
                border: "1px solid var(--border)",
                background: "rgba(0, 0, 0, 0.12)",
                color: "var(--text)",
                borderRadius: 12,
                padding: "10px 12px",
                fontSize: 14,
                outline: "none",
              }}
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

      {accounts.length > 0 && (
        <div className="stack">
          {TYPES.map((t) => {
            const items = grouped.get(t) ?? [];
            if (items.length === 0) return null;

            return (
              <div key={t} className="stack" style={{ gap: 8 }}>
                <div className="muted" style={{ fontSize: 12, textTransform: "capitalize" }}>
                  {t} ({items.length})
                </div>

                <div className="stack" style={{ gap: 8 }}>
                  {items.map((a) => (
                    <div key={a.accountKey} className="row space" style={{ gap: 12 }}>
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontWeight: 800 }}>{a.name}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {(a.institution ?? "—")} • {a.currency} • {a.isActive ? "Active" : "Inactive"}
                        </div>
                      </div>

                      <div className="row" style={{ gap: 8 }}>
                        <button onClick={() => onToggleActive(a)}>
                          {a.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button onClick={() => onDelete(a)} style={{ borderColor: "rgba(255,92,122,0.35)" }}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
