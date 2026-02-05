// finance-frontend/src/lib/accounts.ts
import { apiFetch } from "./api";

export type Account = {
  accountKey: string;
  name: string;
  institution: string | null;
  type: string;
  isActive: boolean;
  currency: string;
  notes: string | null;
  openedAt: string | null;
  startingBalance: string;
  currentBalance: string;
  createdAt: string;
  updatedAt: string;
};

export async function listAccounts(opts: { includeInactive?: boolean } = {}) {
  const qs = new URLSearchParams();
  if (opts.includeInactive) qs.set("includeInactive", "true");
  const suffix = qs.toString() ? `?${qs}` : "";
  const res = await apiFetch<{ accounts: Account[] }>(`/api/accounts${suffix}`, { method: "GET" });
  return res.accounts;
}

export async function getAccount(accountKey: string) {
  const res = await apiFetch<{ account: Account }>(`/api/accounts/${encodeURIComponent(accountKey)}`, {
    method: "GET",
  });
  return res.account;
}

export async function createAccount(input: {
  name: string;
  institution?: string;
  type: string;
  currency?: string;
  notes?: string;
  openedAt?: string;
  startingBalance?: string | number;
  currentBalance?: string | number;
}) {
  const res = await apiFetch<{ account: Account }>(`/api/accounts`, {
    method: "POST",
    json: input,
  });
  return res.account;
}

export async function updateAccount(
  accountKey: string,
  input: Partial<{
    name: string;
    institution: string | null;
    type: string;
    currency: string;
    notes: string | null;
    openedAt: string | null;
    isActive: boolean;
    startingBalance: string | number;
    currentBalance: string | number;
  }>
) {
  const res = await apiFetch<{ account: Account }>(`/api/accounts/${accountKey}`, {
    method: "PATCH",
    json: input as Record<string, any>,
  });
  return res.account;
}

export async function archiveAccount(accountKey: string) {
  await apiFetch<{ ok: true }>(`/api/accounts/${accountKey}`, { method: "DELETE" });
}
