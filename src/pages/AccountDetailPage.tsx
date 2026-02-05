import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link, useParams } from "react-router-dom";
import { getAccount, type Account } from "../lib/accounts";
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

export function AccountDetailPage() {
  const { accountKey: accountKeyParam } = useParams();
  const accountKey = accountKeyParam ? decodeURIComponent(accountKeyParam) : "";

  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>([]);

  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [limit, setLimit] = useState<number>(200);

  const categoriesById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  async function refresh() {
    if (!accountKey) return;
    try {
      setRunning(true);
      const [a, c, txns] = await Promise.all([
        getAccount(accountKey),
        listCategories(),
        listTransactions({
          accountKey,
          from: from || undefined,
          to: to || undefined,
          limit,
        }),
      ]);
      setAccount(a);
      setCategories(c);
      setTransactions(txns);
    } catch (e: any) {
      toast.error(e.message || "Failed to load account");
    } finally {
      setRunning(false);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await refresh();
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountKey]);

  const total = useMemo(() => {
    let sum = 0;
    for (const t of transactions) {
      const n = Number(t.amount);
      if (Number.isFinite(n)) sum += n;
    }
    return sum;
  }, [transactions]);

  if (!accountKey) {
    return (
      <div className="page">
        <div className="container stack">
          <div className="card">
            <div className="muted">Missing accountKey</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container stack" style={{ width: "min(1100px, 100%)" }}>
        <header className="row space">
          <div className="stack" style={{ gap: 6 }}>
            <h1>{account?.name ?? "Account"}</h1>
            <div className="muted">
              {loading ? "Loading…" : `${transactions.length} shown`} • Total:{" "}
              {formatMoney(String(total), account?.currency ?? "USD")}
            </div>
          </div>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <Link to="/accounts">Accounts</Link>
            <Link to="/transactions">All transactions</Link>
          </div>
        </header>

        <div className="card stack">
          <div className="row space">
            <strong>Account info</strong>
            <span className="muted" style={{ fontSize: 12 }}>
              Key: <code>{accountKey}</code>
            </span>
          </div>

          {account ? (
            <div className="stack" style={{ gap: 6 }}>
              <div className="muted">
                {account.institution ?? "—"} • {account.type} • {account.currency}{" "}
                {!account.isActive ? "• archived" : ""}
              </div>
              <div className="muted">
                Starting: {formatMoney(account.startingBalance, account.currency)} • Current:{" "}
                {formatMoney(account.currentBalance, account.currency)}
              </div>
              {account.openedAt ? (
                <div className="muted" style={{ fontSize: 12 }}>
                  Opened: {account.openedAt.slice(0, 10)}
                </div>
              ) : null}
              {account.notes ? (
                <div className="muted" style={{ fontSize: 12 }}>
                  Notes: {account.notes}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="muted">Account not found.</div>
          )}
        </div>

        <div className="card stack">
          <div className="row space">
            <strong>Filters</strong>
            <button onClick={() => refresh()} disabled={running || loading}>
              {running ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          <div className="row" style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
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
            <strong>Transactions</strong>
            <span className="muted" style={{ fontSize: 12 }}>
              Newest → oldest
            </span>
          </div>

          {loading ? (
            <div className="muted">Loading…</div>
          ) : transactions.length === 0 ? (
            <div className="muted">No transactions match these filters.</div>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {transactions.map((t) => {
                const cat = t.categoryId ? categoriesById.get(t.categoryId) : null;
                const title = t.merchantCanonical || t.descriptionRaw || "(no description)";
                return (
                  <div key={t.txnId} className="card" style={{ background: "transparent" }}>
                    <div className="row space" style={{ alignItems: "flex-start", gap: 12 }}>
                      <div className="stack" style={{ gap: 4 }}>
                        <div style={{ fontWeight: 700 }}>{title}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {fmtDate(t.postedDate)} • {t.type} {t.isExcluded ? " • excluded" : ""}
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
                        {formatMoney(t.amount, account?.currency ?? "USD")}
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

