// finance-frontend/src/pages/RulesPage.tsx
import { PageHeader } from "../components/PageHeader";

export function RulesPage() {
  return (
    <div className="stack">
      <PageHeader
        title="Rules"
        subtitle="Categorization and normalization rules (coming next)."
      />
      <div className="card">
        <div className="muted">
          Next step: Rules CRUD + priority ordering + enable/disable.
        </div>
      </div>
    </div>
  );
}
