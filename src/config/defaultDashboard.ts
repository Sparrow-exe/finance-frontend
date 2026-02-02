// finance-frontend/src/config/defaultDashboard.ts
import type { DashboardConfig } from "../types/dashboard";

/**
 * Default dashboard configuration for new users
 * This defines the initial layout when a user first accesses the app
 */
export const DEFAULT_DASHBOARD_CONFIG: DashboardConfig = {
  version: 1,
  columns: 4, // 4-column grid
  cards: [
    {
      id: "overview-1",
      type: "overview",
      size: "large",
      infoLevel: "standard",
      position: 0,
    },
    {
      id: "accounts-1",
      type: "accounts",
      size: "medium",
      infoLevel: "standard",
      position: 1,
    },
    {
      id: "quick-actions-1",
      type: "quickActions",
      size: "medium",
      infoLevel: "standard",
      position: 2,
    },
  ],
};

/**
 * Get the default dashboard configuration
 * Can be extended in the future to support user-specific defaults
 */
export function getDefaultDashboardConfig(): DashboardConfig {
  return JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_CONFIG)); // Deep clone to avoid mutations
}
