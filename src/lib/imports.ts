import { apiFetch } from "./api";

export async function importRegions(input: {
  csvText: string;
  fileName?: string | null;
  skipPending?: boolean;
  createMissingAccounts?: boolean;
  createExceptions?: boolean;
}) {
  return apiFetch<{
    importBatchId: string;
    importLog: any;
    summary: {
      rows: number;
      createdTransactions: number;
      skippedPending: number;
      skippedDuplicates: number;
      parseErrors: number;
      exceptionsCreated: number;
    };
  }>(`/api/imports/regions`, {
    method: "POST",
    json: input as any,
  });
}

