import { useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { importRegions } from "../lib/imports";
import { listTransactions, type LedgerTransaction } from "../lib/transactions";

function fmtAmount(a: string) {
  const n = Number(a);
  if (!Number.isFinite(n)) return a;
  const abs = Math.abs(n).toFixed(2);
  return `${n < 0 ? "-" : ""}$${abs}`;
}

export function ImportPage() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string>("");
  const [skipPending, setSkipPending] = useState(true);
  const [createMissingAccounts, setCreateMissingAccounts] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [txns, setTxns] = useState<LedgerTransaction[]>([]);

  async function onPickFile(f: File | null) {
    if (!f) return;
    setFileName(f.name);
    const text = await f.text();
    setCsvText(text);
  }

  async function onImport(e: React.FormEvent) {
    e.preventDefault();
    if (!csvText.trim()) {
      toast.error("Select a CSV file first");
      return;
    }
    try {
      setRunning(true);
      setResult(null);
      setTxns([]);
      const res = await importRegions({
        csvText,
        fileName,
        skipPending,
        createMissingAccounts,
      });
      setResult(res);
      toast.success("Import complete");

      const imported = await listTransactions({ importBatchId: res.importBatchId, limit: 25 });
      setTxns(imported);
    } catch (e: any) {
      toast.error(e.message || "Import failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="page">
      <div className="container stack" style={{ width: "min(980px, 100%)" }}>
        <header className="row space">
          <div className="stack" style={{ gap: 6 }}>
            <h1>Import</h1>
            <div className="muted">Upload a Regions CSV export and normalize into transactions.</div>
          </div>
          <div className="row">
            <Link to="/">Dashboard</Link>
          </div>
        </header>

        <div className="card stack">
          <form className="stack" onSubmit={onImport}>
            <label>
              <span>Regions CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <div className="row">
              <label style={{ flex: 1 }}>
                <span>Skip pending</span>
                <div className="row" style={{ justifyContent: "flex-start" }}>
                  <input
                    type="checkbox"
                    checked={skipPending}
                    onChange={(e) => setSkipPending(e.target.checked)}
                  />
                  <span className="muted">Ignore rows where Pending = true</span>
                </div>
              </label>

              <label style={{ flex: 1 }}>
                <span>Create missing accounts</span>
                <div className="row" style={{ justifyContent: "flex-start" }}>
                  <input
                    type="checkbox"
                    checked={createMissingAccounts}
                    onChange={(e) => setCreateMissingAccounts(e.target.checked)}
                  />
                  <span className="muted">Auto-create accounts from the CSV Account column</span>
                </div>
              </label>
            </div>

            <button className="primary" type="submit" disabled={running}>
              {running ? "Importing…" : "Import Regions CSV"}
            </button>
          </form>

          {fileName && (
            <div className="muted" style={{ fontSize: 12 }}>
              Selected: {fileName} • {Math.round(csvText.length / 1024)} KB
            </div>
          )}
        </div>

        {result && (
          <div className="card stack">
            <strong>Summary</strong>
            <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{JSON.stringify(result.summary, null, 2)}</pre>
            <div className="muted" style={{ fontSize: 12 }}>
              importBatchId: <code>{result.importBatchId}</code>
            </div>
          </div>
        )}

        {txns.length > 0 && (
          <div className="card stack">
            <div className="row space">
              <strong>Imported transactions (latest)</strong>
              <span className="muted" style={{ fontSize: 12 }}>
                showing {txns.length}
              </span>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              {txns.map((t) => (
                <div key={t.txnId} className="row space" style={{ gap: 10 }}>
                  <div className="stack" style={{ gap: 2 }}>
                    <div style={{ fontWeight: 700 }}>
                      {t.merchantCanonical ?? t.descriptionRaw ?? "(no description)"}
                    </div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {new Date(t.postedDate).toLocaleDateString()} • {t.type} • {t.accountKey}
                      {t.isExcluded ? " • excluded" : ""}
                    </div>
                  </div>
                  <div style={{ fontVariantNumeric: "tabular-nums" }}>{fmtAmount(t.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

