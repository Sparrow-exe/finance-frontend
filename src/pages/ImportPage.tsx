// finance-frontend/src/pages/ImportPage.tsx
import { PageHeader } from "../components/PageHeader";

export function ImportPage() {
  return (
    <div className="stack">
      <PageHeader
        title="Import"
        subtitle="CSV ingestion pipeline (after Rules)."
      />
      <div className="card">
        <div className="muted">
          Coming soon: upload CSV, normalize rows, apply rules, create ledger + exceptions.
        </div>
      </div>
    </div>
  );
}
