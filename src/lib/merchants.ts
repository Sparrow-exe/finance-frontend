import { apiFetch } from "./api";
import type { Matcher } from "./rules";

export type MerchantSummary = {
  id: string;
  name: string;
  defaultCategoryId: string | null;
  defaultType: string | null;
  excludeDefault: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string;
  matchersCount: number;
};

export type MerchantDetail = Omit<MerchantSummary, "matchersCount"> & {
  matchers: Matcher[];
};

export async function listMerchants() {
  const res = await apiFetch<{ merchants: MerchantSummary[] }>(`/api/merchants`, { method: "GET" });
  return res.merchants;
}

export async function getMerchant(id: string) {
  const res = await apiFetch<{ merchant: MerchantDetail }>(`/api/merchants/${encodeURIComponent(id)}`, { method: "GET" });
  return res.merchant;
}

export async function createMerchant(input: {
  name: string;
  defaultCategoryId?: string | null;
  defaultType?: string | null;
  excludeDefault?: boolean;
  notes?: string | null;
}) {
  const res = await apiFetch<{ merchant: MerchantDetail }>(`/api/merchants`, {
    method: "POST",
    json: input as Record<string, any>,
  });
  return res.merchant;
}

export async function updateMerchant(
  id: string,
  input: Partial<{
    name: string;
    defaultCategoryId: string | null;
    defaultType: string | null;
    excludeDefault: boolean;
    notes: string | null;
  }>
) {
  const res = await apiFetch<{ merchant: MerchantDetail }>(`/api/merchants/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: input as Record<string, any>,
  });
  return res.merchant;
}

export async function deleteMerchant(id: string) {
  await apiFetch<{ ok: true }>(`/api/merchants/${encodeURIComponent(id)}`, { method: "DELETE" });
}

