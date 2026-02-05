import { apiFetch } from "./api";

export type LedgerTransaction = {
  txnId: string;
  postedDate: string;
  amount: string;
  currency: string;
  accountKey: string;
  merchantCanonical: string | null;
  merchantId: string | null;
  categoryId: string | null;
  type: string;
  descriptionRaw: string | null;
  memo: string | null;
  importBatchId: string | null;
  source: string | null;
  isExcluded: boolean;
  dedupeHash: string | null;
  statementRowId: number | null;
  createdAt: string;
  lastUpdatedAt: string;
};

export async function listTransactions(opts: {
  importBatchId?: string;
  accountKey?: string;
  from?: string;
  to?: string;
  limit?: number;
} = {}) {
  const qs = new URLSearchParams();
  if (opts.importBatchId) qs.set("importBatchId", opts.importBatchId);
  if (opts.accountKey) qs.set("accountKey", opts.accountKey);
  if (opts.from) qs.set("from", opts.from);
  if (opts.to) qs.set("to", opts.to);
  if (opts.limit) qs.set("limit", String(opts.limit));

  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<{ transactions: LedgerTransaction[] }>(`/api/transactions${suffix}`, { method: "GET" });
  return res.transactions;
}

