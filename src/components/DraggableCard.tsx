// finance-frontend/src/components/DraggableCard.tsx
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { DashboardCardInstance, CardSize } from "../types/dashboard";
import { DashboardCard } from "./DashboardCard";

interface DraggableCardProps {
  cardInstance: DashboardCardInstance;
  isEditMode: boolean;
  onUpdateCard: (cardId: string, updates: Partial<DashboardCardInstance>) => void;
  onRemoveCard: (cardId: string) => void;
}

/**
 * Wrapper for DashboardCard that makes it draggable in edit mode
 */
export function DraggableCard({
  cardInstance,
  isEditMode,
  onUpdateCard,
  onRemoveCard,
}: DraggableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: cardInstance.id,
    disabled: !isEditMode,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`dashboard-card-container dashboard-card-container--${cardInstance.size} ${isDragging ? "dragging" : ""}`}
    >
      {/* Drag handle - only visible in edit mode */}
      {isEditMode && (
        <div className="drag-handle" {...attributes} {...listeners}>
          <span style={{ cursor: "grab", fontSize: "1.2rem", userSelect: "none" }}>
            ⋮⋮
          </span>
        </div>
      )}

      <DashboardCard cardInstance={cardInstance} isEditMode={isEditMode} />

      {/* Card controls in edit mode */}
      {isEditMode && (
        <div className="card-controls">
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <select
              value={cardInstance.size}
              onChange={(e) =>
                onUpdateCard(cardInstance.id, { size: e.target.value as CardSize })
              }
              style={{ fontSize: "0.85rem", padding: "4px 8px" }}
            >
              <option value="small">Small (minimal info)</option>
              <option value="medium">Medium (standard info)</option>
              <option value="large">Large (detailed info)</option>
            </select>

            <button
              onClick={() => onRemoveCard(cardInstance.id)}
              style={{
                fontSize: "0.85rem",
                padding: "4px 12px",
                background: "var(--danger)",
                color: "white",
                border: "none",
              }}
            >
              Remove
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
