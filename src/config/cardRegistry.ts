// finance-frontend/src/config/cardRegistry.ts
import type { CardMetadata } from "../types/dashboard";
import { AccountsPreviewCard } from "../components/AccountsPreviewCard";
import { OverviewCard } from "../components/OverviewCard";
import { QuickActionsCard } from "../components/QuickActionsCard";

/**
 * Registry of all available dashboard cards
 * Maps card type ID to its metadata and component
 */
export const CARD_REGISTRY: Record<string, CardMetadata> = {
  overview: {
    id: "overview",
    name: "Overview",
    description: "Financial overview with net worth and key metrics",
    component: OverviewCard,
    defaultSize: "large",
    availableSizes: ["medium", "large"],
    defaultInfoLevel: "standard",
    availableInfoLevels: ["minimal", "standard", "detailed"],
    icon: "📊",
    category: "finance",
    navigateTo: undefined, // No navigation for overview
  },

  accounts: {
    id: "accounts",
    name: "Accounts",
    description: "Preview of your financial accounts",
    component: AccountsPreviewCard,
    defaultSize: "medium",
    availableSizes: ["small", "medium", "large"],
    defaultInfoLevel: "standard",
    availableInfoLevels: ["minimal", "standard", "detailed"],
    icon: "💳",
    category: "finance",
    navigateTo: "/accounts",
  },

  quickActions: {
    id: "quickActions",
    name: "Quick Actions",
    description: "Common actions and shortcuts",
    component: QuickActionsCard,
    defaultSize: "medium",
    availableSizes: ["small", "medium", "large"],
    defaultInfoLevel: "standard",
    availableInfoLevels: ["minimal", "standard", "detailed"],
    icon: "⚡",
    category: "utilities",
    navigateTo: undefined,
  },
};

/**
 * Get card metadata by ID
 */
export function getCardMetadata(cardType: string): CardMetadata | undefined {
  return CARD_REGISTRY[cardType];
}

/**
 * Get all available card types
 */
export function getAllCardTypes(): CardMetadata[] {
  return Object.values(CARD_REGISTRY);
}

/**
 * Get cards by category
 */
export function getCardsByCategory(category: string): CardMetadata[] {
  return Object.values(CARD_REGISTRY).filter((card) => card.category === category);
}
