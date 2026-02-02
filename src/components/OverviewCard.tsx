// finance-frontend/src/components/OverviewCard.tsx
import type { CardProps } from "../types/dashboard";

export function OverviewCard({ infoLevel }: CardProps) {
  // TODO: These will be calculated from real data once transactions are implemented
  const netWorth = 0;
  const thisMonth = 0;
  const cash = 0;

  // Minimal view: Just show net worth
  if (infoLevel === "minimal") {
    return (
      <div style={{ textAlign: "center", padding: "16px 0" }}>
        <div className="muted" style={{ fontSize: "0.85rem", marginBottom: 8 }}>
          Net Worth
        </div>
        <div style={{ fontSize: "2.5rem", fontWeight: 700 }}>
          ${netWorth.toLocaleString()}
        </div>
      </div>
    );
  }

  // Standard view: Show three metrics in a row
  if (infoLevel === "standard") {
    return (
      <div className="row space" style={{ gap: 24 }}>
        <div style={{ flex: 1, textAlign: "center" }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            Net worth
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 600 }}>
            ${netWorth.toLocaleString()}
          </div>
        </div>

        <div style={{ flex: 1, textAlign: "center" }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            This month
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 600 }}>
            ${thisMonth.toLocaleString()}
          </div>
        </div>

        <div style={{ flex: 1, textAlign: "center" }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            Cash
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 600 }}>
            ${cash.toLocaleString()}
          </div>
        </div>
      </div>
    );
  }

  // Detailed view: Show more metrics in a grid
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="row space" style={{ gap: 24 }}>
        <div style={{ flex: 1 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            Net worth
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>
            ${netWorth.toLocaleString()}
          </div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
            All accounts combined
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            This month
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>
            ${thisMonth.toLocaleString()}
          </div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
            Income - Expenses
          </div>
        </div>
      </div>

      <div className="row space" style={{ gap: 24 }}>
        <div style={{ flex: 1 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            Cash & Checking
          </div>
          <div style={{ fontSize: "1.4rem", fontWeight: 600 }}>
            ${cash.toLocaleString()}
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            Investments
          </div>
          <div style={{ fontSize: "1.4rem", fontWeight: 600 }}>
            $—
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            Debt
          </div>
          <div style={{ fontSize: "1.4rem", fontWeight: 600 }}>
            $—
          </div>
        </div>
      </div>

      <div className="muted" style={{ fontSize: 12, textAlign: "center", marginTop: 8 }}>
        Real-time calculations coming soon
      </div>
    </div>
  );
}
