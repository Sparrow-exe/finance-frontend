// finance-frontend/src/pages/DashboardPage.tsx
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { PageHeader } from "../components/PageHeader";
import { DraggableCard } from "../components/DraggableCard";
import { getDashboardConfig, saveDashboardConfig, resetDashboardConfig } from "../lib/dashboard";
import type { DashboardConfig, DashboardCardInstance } from "../types/dashboard";
import { getAllCardTypes } from "../config/cardRegistry";
import { getInfoLevelForSize } from "../lib/cardUtils";

export function DashboardPage() {
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfig | null>(null);
  const [savedConfig, setSavedConfig] = useState<DashboardConfig | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Setup sensors for drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Load dashboard configuration from API
  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      const config = await getDashboardConfig();
      setDashboardConfig(config);
      setSavedConfig(JSON.parse(JSON.stringify(config))); // Deep clone
    } catch (e: any) {
      toast.error(e.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  function enterEditMode() {
    setIsEditMode(true);
    // Save current state for potential cancel
    setSavedConfig(JSON.parse(JSON.stringify(dashboardConfig)));
  }

  function cancelEdit() {
    // Restore saved config
    setDashboardConfig(savedConfig);
    setIsEditMode(false);
    toast.success("Changes cancelled");
  }

  async function saveChanges() {
    if (!dashboardConfig) return;

    try {
      setSaving(true);
      await saveDashboardConfig(dashboardConfig);
      setSavedConfig(JSON.parse(JSON.stringify(dashboardConfig)));
      setIsEditMode(false);
      toast.success("Dashboard saved successfully!");
    } catch (e: any) {
      toast.error(e.message || "Failed to save dashboard");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!confirm("Are you sure you want to reset your dashboard to default? This cannot be undone.")) {
      return;
    }

    try {
      setSaving(true);
      const config = await resetDashboardConfig();
      setDashboardConfig(config);
      setSavedConfig(JSON.parse(JSON.stringify(config)));
      setIsEditMode(false);
      toast.success("Dashboard reset to default");
    } catch (e: any) {
      toast.error(e.message || "Failed to reset dashboard");
    } finally {
      setSaving(false);
    }
  }

  function updateCard(cardId: string, updates: Partial<DashboardCardInstance>) {
    if (!dashboardConfig) return;

    // If size is being updated, automatically set the appropriate info level
    if (updates.size) {
      updates.infoLevel = getInfoLevelForSize(updates.size);
    }

    setDashboardConfig({
      ...dashboardConfig,
      cards: dashboardConfig.cards.map((card) =>
        card.id === cardId ? { ...card, ...updates } : card
      ),
    });
  }

  function removeCard(cardId: string) {
    if (!dashboardConfig) return;

    setDashboardConfig({
      ...dashboardConfig,
      cards: dashboardConfig.cards.filter((card) => card.id !== cardId),
    });
    toast.success("Card removed");
  }

  function addCard(cardType: string) {
    if (!dashboardConfig) return;

    const cardMetadata = getAllCardTypes().find((c) => c.id === cardType);
    if (!cardMetadata) return;

    const defaultSize = cardMetadata.defaultSize;
    const newCard: DashboardCardInstance = {
      id: `${cardType}-${Date.now()}`,
      type: cardType,
      size: defaultSize,
      infoLevel: getInfoLevelForSize(defaultSize), // Auto-set based on size
      position: dashboardConfig.cards.length,
    };

    setDashboardConfig({
      ...dashboardConfig,
      cards: [...dashboardConfig.cards, newCard],
    });
    toast.success(`${cardMetadata.name} card added`);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id || !dashboardConfig) {
      return;
    }

    const oldIndex = dashboardConfig.cards.findIndex((card) => card.id === active.id);
    const newIndex = dashboardConfig.cards.findIndex((card) => card.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Reorder the cards array
    const reorderedCards = arrayMove(dashboardConfig.cards, oldIndex, newIndex);

    // Update positions
    const cardsWithUpdatedPositions = reorderedCards.map((card, index) => ({
      ...card,
      position: index,
    }));

    setDashboardConfig({
      ...dashboardConfig,
      cards: cardsWithUpdatedPositions,
    });
  }

  const hasUnsavedChanges =
    JSON.stringify(dashboardConfig) !== JSON.stringify(savedConfig);

  if (loading) {
    return (
      <div className="stack">
        <PageHeader title="Dashboard" subtitle="Your financial overview" />
        <div className="card">
          <div className="muted">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  if (!dashboardConfig) {
    return (
      <div className="stack">
        <PageHeader title="Dashboard" subtitle="Your financial overview" />
        <div className="card">
          <div className="error">Failed to load dashboard configuration</div>
        </div>
      </div>
    );
  }

  // Sort cards by position
  const sortedCards = [...dashboardConfig.cards].sort((a, b) => a.position - b.position);

  // Available cards that aren't already on the dashboard
  const availableCardTypes = getAllCardTypes().filter(
    (cardType) => !dashboardConfig.cards.some((card) => card.type === cardType.id)
  );

  return (
    <div className="stack">
      <PageHeader
        title="Dashboard"
        subtitle={isEditMode ? "Edit mode - Customize your dashboard" : "Your financial overview"}
        right={
          <div className="row" style={{ gap: 10 }}>
            {isEditMode ? (
              <>
                <button onClick={cancelEdit} disabled={saving}>
                  Cancel
                </button>
                <button
                  onClick={saveChanges}
                  className="primary"
                  disabled={!hasUnsavedChanges || saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </>
            ) : (
              <>
                <button onClick={handleReset}>Reset to Default</button>
                <button onClick={enterEditMode} className="primary">
                  Edit Dashboard
                </button>
              </>
            )}
          </div>
        }
      />

      {isEditMode && hasUnsavedChanges && (
        <div className="card" style={{ background: "rgba(124, 156, 255, 0.1)", border: "1px solid var(--accent)" }}>
          <div style={{ fontSize: "0.9rem" }}>
            ⚠️ You have unsaved changes. Click <strong>Save Changes</strong> to keep them.
          </div>
        </div>
      )}

      {isEditMode && availableCardTypes.length > 0 && (
        <div className="card stack">
          <h3 style={{ margin: 0, marginBottom: 12 }}>Add Card</h3>
          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            {availableCardTypes.map((cardType) => (
              <button
                key={cardType.id}
                onClick={() => addCard(cardType.id)}
                style={{ fontSize: "0.9rem" }}
              >
                {cardType.icon} {cardType.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sortedCards.map((card) => card.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="dashboard-grid">
            {sortedCards.map((cardInstance) => (
              <DraggableCard
                key={cardInstance.id}
                cardInstance={cardInstance}
                isEditMode={isEditMode}
                onUpdateCard={updateCard}
                onRemoveCard={removeCard}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {sortedCards.length === 0 && (
        <div className="card">
          <div className="muted" style={{ textAlign: "center", padding: "32px 0" }}>
            No cards on your dashboard. {isEditMode && "Add some cards above to get started!"}
          </div>
        </div>
      )}
    </div>
  );
}
