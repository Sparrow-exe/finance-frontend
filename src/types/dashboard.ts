// finance-frontend/src/types/dashboard.ts

/**
 * Size options for dashboard cards
 * - small: 1 column span
 * - medium: 2 column spans
 * - large: 4 column spans (full width)
 */
export type CardSize = "small" | "medium" | "large";

/**
 * Information density levels for cards
 * - minimal: Shows only essential info (e.g., just numbers)
 * - standard: Shows moderate detail (default)
 * - detailed: Shows comprehensive information
 */
export type InfoLevel = "minimal" | "standard" | "detailed";

/**
 * Card metadata from the registry
 */
export interface CardMetadata {
  id: string;
  name: string;
  description: string;
  component: React.ComponentType<CardProps>;
  defaultSize: CardSize;
  availableSizes: CardSize[];
  defaultInfoLevel: InfoLevel;
  availableInfoLevels: InfoLevel[];
  icon?: string;
  category?: string;
  navigateTo?: string; // Route to navigate when card header is clicked
}

/**
 * Props passed to all card components
 */
export interface CardProps {
  infoLevel: InfoLevel;
  size: CardSize;
}

/**
 * Instance of a card on the dashboard
 */
export interface DashboardCardInstance {
  id: string; // Unique instance ID (UUID)
  type: string; // Card type from registry (e.g., 'accounts', 'overview')
  size: CardSize;
  infoLevel: InfoLevel;
  position: number; // 0-based sequence in grid
}

/**
 * Complete dashboard configuration
 */
export interface DashboardConfig {
  version: number;
  cards: DashboardCardInstance[];
  columns: number; // Grid columns (e.g., 4 for 4-column grid)
}
