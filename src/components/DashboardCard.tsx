// finance-frontend/src/components/DashboardCard.tsx
import { useNavigate } from "react-router-dom";
import type { DashboardCardInstance } from "../types/dashboard";
import { getCardMetadata } from "../config/cardRegistry";

interface DashboardCardProps {
  cardInstance: DashboardCardInstance;
  isEditMode?: boolean;
}

/**
 * Wrapper component for all dashboard cards
 * Handles card styling, size, navigation, and rendering the card content
 */
export function DashboardCard({ cardInstance, isEditMode = false }: DashboardCardProps) {
  const navigate = useNavigate();
  const metadata = getCardMetadata(cardInstance.type);

  if (!metadata) {
    return (
      <div className="card">
        <div className="error">Unknown card type: {cardInstance.type}</div>
      </div>
    );
  }

  const CardComponent = metadata.component;
  const { size, infoLevel } = cardInstance;

  // Handle card header click for navigation
  const handleHeaderClick = () => {
    if (!isEditMode && metadata.navigateTo) {
      navigate(metadata.navigateTo);
    }
  };

  // Calculate grid column span based on size
  const getColumnSpan = () => {
    switch (size) {
      case "small":
        return 1;
      case "medium":
        return 2;
      case "large":
        return 4; // Full width
      default:
        return 2;
    }
  };

  return (
    <div
      className={`card dashboard-card dashboard-card--${size}`}
      style={{
        gridColumn: `span ${getColumnSpan()}`,
      }}
    >
      <div className="card-header">
        <h3
          className={metadata.navigateTo ? "card-title-clickable" : ""}
          onClick={handleHeaderClick}
          style={{
            margin: 0,
            fontSize: "16px",
            fontWeight: 600,
            color: "var(--text)",
            cursor: metadata.navigateTo ? "pointer" : "default",
          }}
        >
          {metadata.icon && <span style={{ marginRight: 8 }}>{metadata.icon}</span>}
          {metadata.name}
        </h3>
      </div>

      <div className="card-content">
        <CardComponent size={size} infoLevel={infoLevel} />
      </div>
    </div>
  );
}
