// finance-frontend/src/lib/dashboard.ts
import { apiFetch } from "./api";
import type { DashboardConfig } from "../types/dashboard";

/**
 * Get user's dashboard configuration from the API
 */
export async function getDashboardConfig(): Promise<DashboardConfig> {
  const response = await apiFetch<{ config: DashboardConfig }>("/api/dashboard", {
    method: "GET",
  });
  return response.config;
}

/**
 * Save dashboard configuration to the API
 */
export async function saveDashboardConfig(config: DashboardConfig): Promise<void> {
  await apiFetch("/api/dashboard", {
    method: "PUT",
    json: { config },
  });
}

/**
 * Reset dashboard to default configuration
 */
export async function resetDashboardConfig(): Promise<DashboardConfig> {
  const response = await apiFetch<{ config: DashboardConfig }>("/api/dashboard/reset", {
    method: "POST",
  });
  return response.config;
}
