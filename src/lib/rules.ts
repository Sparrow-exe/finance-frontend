import { apiFetch } from "./api";

export type Matcher = {
  id: number;
  priority: number;
  matchType: "exact" | "contains" | "startsWith" | "endsWith" | "regex";
  pattern: string;
  merchantId: string;
  overrideCategoryId: string | null;
  overrideType: string | null;
  overrideExclude: boolean | null;
  enabled: boolean;
  conditionsJson: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string;
};

export async function listMatchers(opts: { merchantId?: string } = {}) {
  const qs = opts.merchantId ? `?merchantId=${encodeURIComponent(opts.merchantId)}` : "";
  const res = await apiFetch<{ rules: Matcher[] }>(`/api/rules${qs}`, { method: "GET" });
  return res.rules;
}

export async function createMatcher(input: {
  merchantId: string;
  priority?: number;
  matchType: Matcher["matchType"];
  pattern: string;
  overrideCategoryId?: string | null;
  overrideType?: string | null;
  overrideExclude?: boolean | null;
  enabled?: boolean;
  conditionsJson?: string | null;
}) {
  const res = await apiFetch<{ rule: Matcher }>(`/api/rules`, {
    method: "POST",
    json: input as Record<string, any>,
  });
  return res.rule;
}

export async function updateMatcher(
  id: number,
  input: Partial<{
    merchantId: string;
    priority: number;
    matchType: Matcher["matchType"];
    pattern: string;
    overrideCategoryId: string | null;
    overrideType: string | null;
    overrideExclude: boolean | null;
    enabled: boolean;
    conditionsJson: string | null;
  }>
) {
  const res = await apiFetch<{ rule: Matcher }>(`/api/rules/${id}`, {
    method: "PATCH",
    json: input as Record<string, any>,
  });
  return res.rule;
}

export async function deleteMatcher(id: number) {
  await apiFetch<{ ok: true }>(`/api/rules/${id}`, { method: "DELETE" });
}

export async function reorderMatchers(ids: number[], opts: { merchantId?: string } = {}) {
  const res = await apiFetch<{ ok: true; rules: Matcher[] }>(`/api/rules/reorder`, {
    method: "POST",
    json: { ids, ...(opts.merchantId ? { merchantId: opts.merchantId } : {}) },
  });
  return res.rules;
}

export async function testMatcher(
  matcherId: number,
  input: { description: string; memo?: string; merchant?: string }
) {
  const res = await apiFetch<{
    input: any;
    rule: Pick<
      Matcher,
      | "id"
      | "merchantId"
      | "priority"
      | "matchType"
      | "pattern"
      | "overrideCategoryId"
      | "overrideType"
      | "overrideExclude"
      | "enabled"
    >;
    matched: boolean;
  }>(`/api/rules/${matcherId}/test`, {
    method: "POST",
    json: input as Record<string, any>,
  });
  return res;
}

export type TxMatch = {
  txnId: string;
  postedDate: string;
  amount: string;
  currency: string;
  accountKey: string;
  descriptionRaw: string | null;
  memo: string | null;
  merchantCanonical: string | null;
  categoryId: string | null;
  type: string;
  isExcluded: boolean;
};

export async function testMatcherAgainstTransactions(
  matcherId: number,
  input: { accountKey?: string; from?: string; to?: string; scanLimit?: number; limit?: number } = {}
) {
  const res = await apiFetch<{
    rule: { id: number; priority: number; matchType: string; pattern: string; enabled: boolean };
    scanned: number;
    returned: number;
    limit: number;
    matches: TxMatch[];
  }>(`/api/rules/${matcherId}/test-transactions`, {
    method: "POST",
    json: input as Record<string, any>,
  });
  return res;
}

