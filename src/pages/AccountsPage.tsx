// finance-frontend/src/pages/AccountsPage.tsx
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { archiveAccount, createAccount, listAccounts, updateAccount, type Account } from "../lib/accounts";

const ACCOUNT_TYPES = ["checking", "savings", "credit", "loan", "cash", "investment"] as const;

export function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [includeInactive, setIncludeInactive] = useState(false);

  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [type, setType] = useState<(typeof ACCOUNT_TYPES)[number]>("checking");
  const [currency, setCurrency] = useState("USD");
  const [openedAt, setOpenedAt] = useState<string>("");
  const [startingBalance, setStartingBalance] = useState<string>("");
  const [currentBalance, setCurrentBalance] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState<Account | null>(null);
  const [editName, setEditName] = useState("");
  const [editInstitution, setEditInstitution] = useState("");
  const [editType, setEditType] = useState<(typeof ACCOUNT_TYPES)[number]>("checking");
  const [editCurrency, setEditCurrency] = useState("USD");
  const [editOpenedAt, setEditOpenedAt] = useState<string>("");
  const [editStartingBalance, setEditStartingBalance] = useState<string>("");
  const [editCurrentBalance, setEditCurrentBalance] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [savingEdit, setSavingEdit] = useState(false);

  const activeCount = useMemo(() => accounts.filter((a) => a.isActive).length, [accounts]);

  function formatMoney(amount: string, currencyCode: string) {
    const n = Number.parseFloat(amount);
    if (!Number.isFinite(n)) return amount;
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: currencyCode }).format(n);
    } catch {
      return n.toFixed(2);
    }
  }

  async function refresh() {
    try {
      setLoading(true);
      const data = await listAccounts({ includeInactive });
      setAccounts(data);
    } catch (e: any) {
      toast.error(e.message || "Failed to load accounts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeInactive]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Account name is required");
      return;
    }

    const cur = currency.trim().toUpperCase();
    if (cur && cur.length !== 3) {
      toast.error("Currency must be a 3-letter code (e.g., USD)");
      return;
    }

    try {
      setCreating(true);
      const created = await createAccount({
        name: name.trim(),
        institution: institution.trim() || undefined,
        type,
        currency: cur || "USD",
        openedAt: openedAt || undefined,
        notes: notes.trim() || undefined,
        startingBalance: startingBalance.trim() || undefined,
        currentBalance: currentBalance.trim() || undefined,
      });
      setAccounts((prev) => [created, ...prev]);
      setName("");
      setInstitution("");
      setType("checking");
      setCurrency("USD");
      setOpenedAt("");
      setStartingBalance("");
      setCurrentBalance("");
      setNotes("");
      toast.success("Account created");
    } catch (e: any) {
      toast.error(e.message || "Failed to create account");
    } finally {
      setCreating(false);
    }
  }

  async function onArchive(accountKey: string) {
    if (!confirm("Archive this account? (You can re-enable it later)")) return;
    try {
      await archiveAccount(accountKey);
      toast.success("Account archived");
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to archive account");
    }
  }

  async function onReEnable(account: Account) {
    try {
      const updated = await updateAccount(account.accountKey, { isActive: true });
      setAccounts((prev) => prev.map((a) => (a.accountKey === updated.accountKey ? updated : a)));
    } catch (e: any) {
      toast.error(e.message || "Failed to update account");
    }
  }

  async function onRename(account: Account) {
    const next = prompt("New account name:", account.name);
    if (next === null) return;
    if (!next.trim()) {
      toast.error("Name cannot be empty");
      return;
    }
    try {
      const updated = await updateAccount(account.accountKey, { name: next.trim() });
      setAccounts((prev) => prev.map((a) => (a.accountKey === updated.accountKey ? updated : a)));
      toast.success("Account updated");
    } catch (e: any) {
      toast.error(e.message || "Failed to update account");
    }
  }

  function onEditStart(account: Account) {
    setEditing(account);
    setEditName(account.name);
    setEditInstitution(account.institution ?? "");
    setEditType((ACCOUNT_TYPES.includes(account.type as any) ? account.type : "checking") as any);
    setEditCurrency((account.currency || "USD").toUpperCase());
    setEditOpenedAt(account.openedAt ? account.openedAt.slice(0, 10) : "");
    setEditStartingBalance(account.startingBalance ?? "");
    setEditCurrentBalance(account.currentBalance ?? "");
    setEditNotes(account.notes ?? "");
  }

  function onEditCancel() {
    setEditing(null);
    setSavingEdit(false);
  }

  async function onEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;

    if (!editName.trim()) {
      toast.error("Account name is required");
      return;
    }

    const cur = editCurrency.trim().toUpperCase();
    if (cur && cur.length !== 3) {
      toast.error("Currency must be a 3-letter code (e.g., USD)");
      return;
    }

    try {
      setSavingEdit(true);
      const updated = await updateAccount(editing.accountKey, {
        name: editName.trim(),
        institution: editInstitution.trim() ? editInstitution.trim() : null,
        type: editType,
        currency: cur || "USD",
        openedAt: editOpenedAt ? editOpenedAt : null,
        notes: editNotes.trim() ? editNotes.trim() : null,
        startingBalance: editStartingBalance.trim() ? editStartingBalance.trim() : undefined,
        currentBalance: editCurrentBalance.trim() ? editCurrentBalance.trim() : undefined,
      });

      setAccounts((prev) => prev.map((a) => (a.accountKey === updated.accountKey ? updated : a)));
      toast.success("Account saved");
      setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to save account");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="page">
      <div className="container stack">
        <header className="row space">
          <div className="stack" style={{ gap: 6 }}>
            <h1>Accounts</h1>
            <div className="muted">
              {loading ? "Loading..." : `${activeCount} active`}
              {includeInactive ? " (including archived)" : ""}
            </div>
          </div>

          <div className="row" style={{ flexWrap: "wrap" }}>
            <Link to="/">Dashboard</Link>
          </div>
        </header>

        <div className="card stack">
          <h3>Create account</h3>
          <form className="stack" onSubmit={onCreate}>
            <label>
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Chase Checking" />
            </label>

            <label>
              Institution (optional)
              <input
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Chase"
              />
            </label>

            <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
              <label style={{ flex: 1, minWidth: 180 }}>
                Type
                <select value={type} onChange={(e) => setType(e.target.value as any)}>
                  {ACCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ flex: 1, minWidth: 180 }}>
                Currency
                <input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="USD" />
              </label>
            </div>

            <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
              <label style={{ flex: 1, minWidth: 180 }}>
                Opened (optional)
                <input type="date" value={openedAt} onChange={(e) => setOpenedAt(e.target.value)} />
              </label>
              <label style={{ flex: 1, minWidth: 180 }}>
                Starting balance (optional)
                <input
                  value={startingBalance}
                  onChange={(e) => setStartingBalance(e.target.value)}
                  placeholder="0.00"
                />
              </label>
            </div>

            <label>
              Current balance (optional)
              <input value={currentBalance} onChange={(e) => setCurrentBalance(e.target.value)} placeholder="0.00" />
            </label>

            <label>
              Notes (optional)
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything to remember..." />
            </label>

            <div className="row space">
              <label className="row" style={{ gap: 8 }}>
                <input
                  type="checkbox"
                  checked={includeInactive}
                  onChange={(e) => setIncludeInactive(e.target.checked)}
                />
                Include archived
              </label>

              <button className="primary" type="submit" disabled={creating}>
                {creating ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </div>

        <div className="card stack">
          <h3>Your accounts</h3>

          {loading ? (
            <div className="muted">Loading accounts...</div>
          ) : accounts.length === 0 ? (
            <div className="muted">No accounts yet.</div>
          ) : (
            <div className="stack">
              {accounts.map((a) => (
                <div key={a.accountKey} className="card" style={{ background: "transparent" }}>
                  <div className="row space" style={{ alignItems: "flex-start" }}>
                    <div className="stack" style={{ gap: 6 }}>
                      <div style={{ fontWeight: 700 }}>
                        <Link to={`/accounts/${encodeURIComponent(a.accountKey)}`}>{a.name}</Link>{" "}
                        {!a.isActive ? <span className="muted">(archived)</span> : null}
                      </div>
                      <div className="muted" style={{ fontSize: 13 }}>
                        {a.institution ?? "—"} • {a.type} • {a.currency}
                      </div>
                      <div className="muted" style={{ fontSize: 13 }}>
                        Starting: {formatMoney(a.startingBalance, a.currency)} • Current:{" "}
                        {formatMoney(a.currentBalance, a.currency)}
                      </div>
                      {a.openedAt ? (
                        <div className="muted" style={{ fontSize: 12 }}>
                          Opened: {a.openedAt.slice(0, 10)}
                        </div>
                      ) : null}
                      {a.notes ? (
                        <div className="muted" style={{ fontSize: 12 }}>
                          Notes: {a.notes}
                        </div>
                      ) : null}
                      <div className="muted" style={{ fontSize: 12 }}>
                        Key: {a.accountKey}
                      </div>
                    </div>

                    <div className="row" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                      <button onClick={() => onEditStart(a)}>Edit</button>
                      <button onClick={() => onRename(a)}>Rename</button>
                      {a.isActive ? (
                        <button onClick={() => onArchive(a.accountKey)}>Archive</button>
                      ) : (
                        <button onClick={() => onReEnable(a)}>Re-enable</button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {editing ? (
          <div className="card stack">
            <h3>Edit account</h3>
            <form className="stack" onSubmit={onEditSave}>
              <label>
                Name
                <input value={editName} onChange={(e) => setEditName(e.target.value)} />
              </label>

              <label>
                Institution
                <input value={editInstitution} onChange={(e) => setEditInstitution(e.target.value)} />
              </label>

              <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
                <label style={{ flex: 1, minWidth: 180 }}>
                  Type
                  <select value={editType} onChange={(e) => setEditType(e.target.value as any)}>
                    {ACCOUNT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ flex: 1, minWidth: 180 }}>
                  Currency
                  <input value={editCurrency} onChange={(e) => setEditCurrency(e.target.value)} />
                </label>
              </div>

              <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
                <label style={{ flex: 1, minWidth: 180 }}>
                  Opened
                  <input type="date" value={editOpenedAt} onChange={(e) => setEditOpenedAt(e.target.value)} />
                </label>

                <label style={{ flex: 1, minWidth: 180 }}>
                  Starting balance
                  <input
                    value={editStartingBalance}
                    onChange={(e) => setEditStartingBalance(e.target.value)}
                    placeholder="0.00"
                  />
                </label>
              </div>

              <label>
                Current balance
                <input
                  value={editCurrentBalance}
                  onChange={(e) => setEditCurrentBalance(e.target.value)}
                  placeholder="0.00"
                />
              </label>

              <label>
                Notes
                <input value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
              </label>

              <div className="row space">
                <button type="button" onClick={onEditCancel} disabled={savingEdit}>
                  Cancel
                </button>
                <button className="primary" type="submit" disabled={savingEdit}>
                  {savingEdit ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
}
