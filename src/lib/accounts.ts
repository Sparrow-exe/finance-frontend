// finance-frontend/src/lib/accounts.ts
import { apiFetch } from "./api";

export type Account = {
  accountKey: string;
  name: string;
  institution: string | null;
  type: "checking" | "savings" | "credit" | "loan" | "cash" | "investment";
  isActive: boolean;
  startingBalance: number;
  currentBalance: number;
  openedAt: string | null;
  notes: string | null;
  currency: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateAccountInput = {
  name: string;
  institution?: string | null;
  type: Account["type"];
  currency?: string;
};

export async function listAccounts() {
  return apiFetch<{ accounts: Account[] }>("/api/accounts", { method: "GET" });
}

export async function createAccount(input: CreateAccountInput) {
  return apiFetch<{ account: Account }>("/api/accounts", {
    method: "POST",
    json: input,
  });
}

export async function updateAccount(accountKey: string, patch: Partial<Pick<Account, "name" | "institution" | "type" | "isActive" | "currency" | "notes">>) {
  return apiFetch<{ account: Account }>(`/api/accounts/${accountKey}`, {
    method: "PUT",
    json: patch,
  });
}

export async function deleteAccount(accountKey: string) {
  return apiFetch<{ ok: true }>(`/api/accounts/${accountKey}`, {
    method: "DELETE",
  });
}
