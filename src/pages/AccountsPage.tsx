import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { Modal } from "../components/Modal";
import { Tabs } from "../components/Tabs";
import { archiveAccount, createAccount, listAccounts, updateAccount, type Account } from "../lib/accounts";

const ACCOUNT_TYPES = ["checking", "savings", "credit", "loan", "cash", "investment"] as const;

type Mode = "create" | "edit";

type AccountDraft = {
  name: string;
  institution: string;
  type: (typeof ACCOUNT_TYPES)[number];
  currency: string;
  openedAt: string;
  startingBalance: string;
  currentBalance: string;
  notes: string;
};

function formatMoney(amount: string, currencyCode: string) {
  const n = Number.parseFloat(amount);
  if (!Number.isFinite(n)) return amount;
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currencyCode }).format(n);
  } catch {
    return n.toFixed(2);
  }
}

function emptyDraft(): AccountDraft {
  return {
    name: "",
    institution: "",
    type: "checking",
    currency: "USD",
    openedAt: "",
    startingBalance: "",
    currentBalance: "",
    notes: "",
  };
}

function draftFromAccount(a: Account): AccountDraft {
  return {
    name: a.name ?? "",
    institution: a.institution ?? "",
    type: (ACCOUNT_TYPES.includes(a.type as any) ? a.type : "checking") as any,
    currency: (a.currency || "USD").toUpperCase(),
    openedAt: a.openedAt ? a.openedAt.slice(0, 10) : "",
    startingBalance: a.startingBalance ?? "",
    currentBalance: a.currentBalance ?? "",
    notes: a.notes ?? "",
  };
}

export function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<"active" | "archived">("active");

  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("create");
  const [editing, setEditing] = useState<Account | null>(null);
  const [draft, setDraft] = useState<AccountDraft>(emptyDraft());
  const [saving, setSaving] = useState(false);

  const active = useMemo(() => accounts.filter((a) => a.isActive), [accounts]);
  const archived = useMemo(() => accounts.filter((a) => !a.isActive), [accounts]);

  const shown = tab === "active" ? active : archived;

  async function refresh() {
    try {
      setLoading(true);
      const data = await listAccounts({ includeInactive: true });
      setAccounts(data);
    } catch (e: any) {
      toast.error(e.message || "Failed to load accounts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openCreate() {
    setMode("create");
    setEditing(null);
    setDraft(emptyDraft());
    setModalOpen(true);
  }

  function openEdit(a: Account) {
    setMode("edit");
    setEditing(a);
    setDraft(draftFromAccount(a));
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setMode("create");
    setDraft(emptyDraft());
  }

  async function onArchive(accountKey: string) {
    if (!confirm("Archive this account? (You can re-enable it later)")) return;
    try {
      await archiveAccount(accountKey);
      toast.success("Account archived");
      await refresh();
      setTab("archived");
    } catch (e: any) {
      toast.error(e.message || "Failed to archive account");
    }
  }

  async function onReEnable(account: Account) {
    try {
      await updateAccount(account.accountKey, { isActive: true });
      toast.success("Account re-enabled");
      await refresh();
      setTab("active");
    } catch (e: any) {
      toast.error(e.message || "Failed to update account");
    }
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.name.trim()) {
      toast.error("Account name is required");
      return;
    }

    const cur = draft.currency.trim().toUpperCase();
    if (cur && cur.length !== 3) {
      toast.error("Currency must be a 3-letter code (e.g., USD)");
      return;
    }

    try {
      setSaving(true);
      if (mode === "create") {
        await createAccount({
          name: draft.name.trim(),
          institution: draft.institution.trim() || undefined,
          type: draft.type,
          currency: cur || "USD",
          openedAt: draft.openedAt || undefined,
          notes: draft.notes.trim() || undefined,
          startingBalance: draft.startingBalance.trim() || undefined,
          currentBalance: draft.currentBalance.trim() || undefined,
        });
        toast.success("Account created");
      } else {
        if (!editing) return;
        await updateAccount(editing.accountKey, {
          name: draft.name.trim(),
          institution: draft.institution.trim() ? draft.institution.trim() : null,
          type: draft.type,
          currency: cur || "USD",
          openedAt: draft.openedAt ? draft.openedAt : null,
          notes: draft.notes.trim() ? draft.notes.trim() : null,
          startingBalance: draft.startingBalance.trim() ? draft.startingBalance.trim() : undefined,
          currentBalance: draft.currentBalance.trim() ? draft.currentBalance.trim() : undefined,
        });
        toast.success("Account saved");
      }

      closeModal();
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to save account");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="shell">
      <div className="row space">
        <div className="stack" style={{ gap: 4 }}>
          <h1>Accounts</h1>
          <div className="muted">{loading ? "Loading…" : `${active.length} active • ${archived.length} archived`}</div>
        </div>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <button className="primary" onClick={openCreate}>
            + Create account
          </button>
        </div>
      </div>

      <div className="row space">
        <Tabs
          items={[
            { key: "active", label: "Active", count: active.length },
            { key: "archived", label: "Archived", count: archived.length },
          ]}
          activeKey={tab}
          onChange={(k) => setTab(k as any)}
        />
        <div className="muted" style={{ fontSize: 12 }}>
          Click an account to view transactions
        </div>
      </div>

      <div className="card stack">
        {loading ? (
          <div className="muted">Loading accounts…</div>
        ) : shown.length === 0 ? (
          <div className="muted">No accounts in this tab.</div>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            {shown.map((a) => (
              <div key={a.accountKey} className="card soft">
                <div className="row space" style={{ alignItems: "flex-start", gap: 12 }}>
                  <div className="stack" style={{ gap: 6 }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>
                      <Link to={`/accounts/${encodeURIComponent(a.accountKey)}`}>{a.name}</Link>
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
                  </div>

                  <div className="row" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <button onClick={() => openEdit(a)}>Edit</button>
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

      <Modal
        title={mode === "create" ? "Create account" : `Edit account`}
        open={modalOpen}
        onClose={closeModal}
      >
        <form className="stack" onSubmit={onSave}>
          <label>
            <span>Name</span>
            <input value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          </label>

          <label>
            <span>Institution (optional)</span>
            <input
              value={draft.institution}
              onChange={(e) => setDraft((d) => ({ ...d, institution: e.target.value }))}
              placeholder="Regions"
            />
          </label>

          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            <label style={{ flex: 1, minWidth: 180 }}>
              <span>Type</span>
              <select value={draft.type} onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value as any }))}>
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ flex: 1, minWidth: 180 }}>
              <span>Currency</span>
              <input
                value={draft.currency}
                onChange={(e) => setDraft((d) => ({ ...d, currency: e.target.value }))}
                placeholder="USD"
              />
            </label>
          </div>

          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            <label style={{ flex: 1, minWidth: 180 }}>
              <span>Opened (optional)</span>
              <input
                type="date"
                value={draft.openedAt}
                onChange={(e) => setDraft((d) => ({ ...d, openedAt: e.target.value }))}
              />
            </label>
            <label style={{ flex: 1, minWidth: 180 }}>
              <span>Starting balance (optional)</span>
              <input
                value={draft.startingBalance}
                onChange={(e) => setDraft((d) => ({ ...d, startingBalance: e.target.value }))}
                placeholder="0.00"
              />
            </label>
          </div>

          <label>
            <span>Current balance (optional)</span>
            <input
              value={draft.currentBalance}
              onChange={(e) => setDraft((d) => ({ ...d, currentBalance: e.target.value }))}
              placeholder="0.00"
            />
          </label>

          <label>
            <span>Notes (optional)</span>
            <input
              value={draft.notes}
              onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              placeholder="Anything to remember…"
            />
          </label>

          <div className="row space" style={{ marginTop: 6 }}>
            <button type="button" onClick={closeModal} disabled={saving}>
              Cancel
            </button>
            <button className="primary" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

