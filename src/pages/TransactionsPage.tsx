import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { listAccounts, type Account } from "../lib/accounts";
import { listCategories, type Category } from "../lib/categories";
import { listTransactions, type LedgerTransaction } from "../lib/transactions";

function formatMoney(amount: string, currency = "USD") {
  const n = Number(amount);
  if (!Number.isFinite(n)) return amount;
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(n);
  } catch {
    const abs = Math.abs(n).toFixed(2);
    return `${n < 0 ? "-" : ""}$${abs}`;
  }
}

function fmtDate(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString();
}

function categoryLabel(cat: Category, byId: Map<string, Category>) {
  const parent = cat.parentId ? byId.get(cat.parentId) : null;
  return parent ? `${parent.name} / ${cat.name}` : cat.name;
}

export function TransactionsPage() {
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>([]);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [accountKey, setAccountKey] = useState<string>("");
  const [importBatchId, setImportBatchId] = useState<string>("");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [limit, setLimit] = useState<number>(200);

  const accountsByKey = useMemo(() => new Map(accounts.map((a) => [a.accountKey, a])), [accounts]);
  const categoriesById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  async function loadMeta() {
    const [a, c] = await Promise.all([listAccounts({ includeInactive: true }), listCategories()]);
    setAccounts(a);
    setCategories(c);
  }

  async function refresh(opts?: { keepLoading?: boolean }) {
    const keepLoading = opts?.keepLoading ?? false;
    try {
      if (!keepLoading) setRunning(true);
      const txns = await listTransactions({
        accountKey: accountKey || undefined,
        importBatchId: importBatchId || undefined,
        from: from || undefined,
        to: to || undefined,
        limit,
      });
      setTransactions(txns);
    } catch (e: any) {
      toast.error(e.message || "Failed to load transactions");
    } finally {
      if (!keepLoading) setRunning(false);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await loadMeta();
        await refresh({ keepLoading: true });
      } catch (e: any) {
        toast.error(e.message || "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = useMemo(() => {
    let sum = 0;
    for (const t of transactions) {
      const n = Number(t.amount);
      if (Number.isFinite(n)) sum += n;
    }
    return sum;
  }, [transactions]);

  return (
    <div className="page">
      <div className="container stack" style={{ width: "min(1100px, 100%)" }}>
        <header className="row space">
          <div className="stack" style={{ gap: 6 }}>
            <h1>Transactions</h1>
            <div className="muted">
              {loading ? "Loading…" : `${transactions.length} shown`} • Total: {formatMoney(String(total))}
            </div>
          </div>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <Link to="/">Dashboard</Link>
          </div>
        </header>

        <div className="card stack">
          <div className="row space">
            <strong>Filters</strong>
            <button onClick={() => refresh()} disabled={running || loading}>
              {running ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          <div className="row" style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
            <label style={{ flex: 1, minWidth: 220 }}>
              <span>Account</span>
              <select value={accountKey} onChange={(e) => setAccountKey(e.target.value)}>
                <option value="">(All)</option>
                {accounts.map((a) => (
                  <option key={a.accountKey} value={a.accountKey}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ flex: 1, minWidth: 220 }}>
              <span>Import batch</span>
              <input
                value={importBatchId}
                onChange={(e) => setImportBatchId(e.target.value)}
                placeholder="regions_2026-..."
              />
            </label>

            <label style={{ flex: 1, minWidth: 170 }}>
              <span>From</span>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>

            <label style={{ flex: 1, minWidth: 170 }}>
              <span>To</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>

            <label style={{ width: 120 }}>
              <span>Limit</span>
              <input
                value={String(limit)}
                onChange={(e) => setLimit(Math.min(Math.max(Number(e.target.value || 0), 1), 500))}
              />
            </label>

            <button className="primary" onClick={() => refresh()} disabled={running || loading}>
              Apply
            </button>
          </div>
        </div>

        <div className="card stack">
          <div className="row space">
            <strong>List</strong>
            <span className="muted" style={{ fontSize: 12 }}>
              Sorted newest → oldest
            </span>
          </div>

          {loading ? (
            <div className="muted">Loading…</div>
          ) : transactions.length === 0 ? (
            <div className="muted">No transactions match these filters.</div>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {transactions.map((t) => {
                const acct = accountsByKey.get(t.accountKey);
                const cat = t.categoryId ? categoriesById.get(t.categoryId) : null;
                const title = t.merchantCanonical || t.descriptionRaw || "(no description)";
                return (
                  <div key={t.txnId} className="card" style={{ background: "transparent" }}>
                    <div className="row space" style={{ alignItems: "flex-start", gap: 12 }}>
                      <div className="stack" style={{ gap: 4 }}>
                        <div style={{ fontWeight: 700 }}>{title}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {fmtDate(t.postedDate)} • {t.type} •{" "}
                          {acct ? (
                            <Link to={`/accounts/${encodeURIComponent(t.accountKey)}`}>{acct.name}</Link>
                          ) : (
                            t.accountKey
                          )}
                          {t.isExcluded ? " • excluded" : ""}
                        </div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          Category: {cat ? categoryLabel(cat, categoriesById) : t.categoryId ?? "(none)"} • Source:{" "}
                          {t.source ?? "—"}
                          {t.importBatchId ? ` • Batch: ${t.importBatchId}` : ""}
                        </div>
                        {t.memo ? (
                          <div className="muted" style={{ fontSize: 12 }}>
                            Memo: {t.memo}
                          </div>
                        ) : null}
                      </div>

                      <div style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>
                        {formatMoney(t.amount, acct?.currency ?? "USD")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

