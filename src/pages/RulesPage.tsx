import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Modal } from "../components/Modal";
import { listCategories, type Category } from "../lib/categories";
import {
  createMerchant,
  deleteMerchant,
  getMerchant,
  listMerchants,
  updateMerchant,
  type MerchantDetail,
  type MerchantSummary,
} from "../lib/merchants";
import {
  createMatcher,
  deleteMatcher,
  reorderMatchers,
  testMatcher,
  testMatcherAgainstTransactions,
  updateMatcher,
  type Matcher,
} from "../lib/rules";

type MatchMode = "auto" | "text" | "regex";
const TYPES = ["expense", "income", "transfer", "refund"] as const;

function hasRegexMeta(s: string) {
  return /[\\^$.*+?()[\]{}|]/.test(s) || /\\[dws]/i.test(s);
}

function escapeRegexLiteral(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildRegexFromText(text: string, opts: { wordBoundaries: boolean }) {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (!trimmed) return "";
  const parts = trimmed.split(" ").map(escapeRegexLiteral);
  const core = parts.join("\\s+");
  return opts.wordBoundaries ? `\\b${core}\\b` : core;
}

function normalizeRegexInput(s: string) {
  let out = s.trim();
  if (out.startsWith("(?i)")) out = out.slice(4).trim();
  if (out.startsWith("/") && out.lastIndexOf("/") > 0) {
    const last = out.lastIndexOf("/");
    const body = out.slice(1, last).trim();
    const flags = out.slice(last + 1).trim();
    if (/^[gimsuy]*$/.test(flags)) out = body;
  }
  return out;
}

function categoryLabel(cat: Category, byId: Map<string, Category>) {
  const parent = cat.parentId ? byId.get(cat.parentId) : null;
  return parent ? `${parent.name} / ${cat.name}` : cat.name;
}

function parseExampleTransactionJson(s: string): { description: string; memo?: string; merchant?: string } {
  const parsed = JSON.parse(s);
  const description = String(parsed.descriptionRaw ?? parsed.description ?? "");
  const memo = parsed.memo !== undefined ? String(parsed.memo ?? "") : undefined;
  const merchant = parsed.merchantCanonical !== undefined ? String(parsed.merchantCanonical ?? "") : undefined;
  return { description, memo, merchant };
}

function matcherSummary(m: Matcher) {
  const pattern = m.matchType === "regex" ? `(?i)${m.pattern}` : m.pattern;
  return `#${m.id} • p${m.priority} • ${m.enabled ? "on" : "off"} • ${m.matchType}: ${pattern}`;
}

type MerchantDraft = {
  name: string;
  defaultCategoryId: string | null;
  defaultType: string;
  excludeDefault: boolean;
  notes: string;
};

type MatcherDraft = {
  priority: string;
  enabled: boolean;
  matchMode: MatchMode;
  matchInput: string;
  wordBoundaries: boolean;
  overrideCategoryId: string | null;
  overrideType: string;
  overrideExclude: "inherit" | "true" | "false";
  conditionsJson: string;
};

function emptyMerchantDraft(): MerchantDraft {
  return {
    name: "",
    defaultCategoryId: null,
    defaultType: "",
    excludeDefault: false,
    notes: "",
  };
}

function emptyMatcherDraft(): MatcherDraft {
  return {
    priority: "10",
    enabled: true,
    matchMode: "auto",
    matchInput: "",
    wordBoundaries: true,
    overrideCategoryId: null,
    overrideType: "",
    overrideExclude: "inherit",
    conditionsJson: "",
  };
}

export function RulesPage() {
  const [loading, setLoading] = useState(true);
  const [merchants, setMerchants] = useState<MerchantSummary[]>([]);
  const [merchantDetail, setMerchantDetail] = useState<MerchantDetail | null>(null);
  const [selectedMerchantId, setSelectedMerchantId] = useState<string | null>(null);
  const [merchantFilter, setMerchantFilter] = useState("");

  const [categories, setCategories] = useState<Category[]>([]);
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  // Merchant modal
  const [merchantModalOpen, setMerchantModalOpen] = useState(false);
  const [merchantSaving, setMerchantSaving] = useState(false);
  const [merchantEditingId, setMerchantEditingId] = useState<string | null>(null);
  const [merchantDraft, setMerchantDraft] = useState<MerchantDraft>(() => emptyMerchantDraft());

  // Matcher modal
  const [matcherModalOpen, setMatcherModalOpen] = useState(false);
  const [matcherSaving, setMatcherSaving] = useState(false);
  const [matcherEditingId, setMatcherEditingId] = useState<number | null>(null);
  const [matcherDraft, setMatcherDraft] = useState<MatcherDraft>(() => emptyMatcherDraft());

  // Testing
  const [exampleJson, setExampleJson] = useState(
    JSON.stringify(
      {
        descriptionRaw: "WM SUPERCENTER 1234 HUNTSVILLE AL",
        memo: "",
        merchantCanonical: "",
        amount: -45.67,
        accountKey: "",
      },
      null,
      2
    )
  );
  const [matcherTestRunningId, setMatcherTestRunningId] = useState<number | null>(null);
  const [matcherTestResult, setMatcherTestResult] = useState<any>(null);
  const [matcherTxnTestResult, setMatcherTxnTestResult] = useState<any>(null);

  const computedRegex = useMemo(() => {
    const input = matcherDraft.matchInput.trim();
    if (!input) return "";
    const mode: MatchMode =
      matcherDraft.matchMode === "auto" ? (hasRegexMeta(input) ? "regex" : "text") : matcherDraft.matchMode;
    if (mode === "text") return buildRegexFromText(input, { wordBoundaries: matcherDraft.wordBoundaries });
    return normalizeRegexInput(input);
  }, [matcherDraft.matchInput, matcherDraft.matchMode, matcherDraft.wordBoundaries]);

  const filteredMerchants = useMemo(() => {
    const q = merchantFilter.trim().toLowerCase();
    if (!q) return merchants;
    return merchants.filter((m) => m.name.toLowerCase().includes(q));
  }, [merchants, merchantFilter]);

  const matchers = useMemo(() => {
    const arr = merchantDetail?.matchers ?? [];
    return arr.slice().sort((a, b) => a.priority - b.priority || a.id - b.id);
  }, [merchantDetail]);

  async function refreshList(opts?: { keepSelection?: boolean }) {
    const keepSelection = opts?.keepSelection ?? true;
    const [cats, ms] = await Promise.all([listCategories(), listMerchants()]);
    setCategories(cats);
    setMerchants(ms);

    const nextSelected =
      keepSelection && selectedMerchantId ? selectedMerchantId : ms[0]?.id ?? null;
    setSelectedMerchantId(nextSelected);
    if (nextSelected) {
      const detail = await getMerchant(nextSelected);
      setMerchantDetail(detail);
    } else {
      setMerchantDetail(null);
    }
  }

  async function selectMerchant(id: string) {
    setSelectedMerchantId(id);
    setMatcherTestResult(null);
    setMatcherTxnTestResult(null);
    const detail = await getMerchant(id);
    setMerchantDetail(detail);
  }

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await refreshList({ keepSelection: false });
      } catch (e: any) {
        toast.error(e.message || "Failed to load rules");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Merchant modal helpers
  function openCreateMerchant() {
    setMerchantEditingId(null);
    setMerchantDraft(emptyMerchantDraft());
    setMerchantModalOpen(true);
  }

  function openEditMerchant() {
    if (!merchantDetail) return;
    setMerchantEditingId(merchantDetail.id);
    setMerchantDraft({
      name: merchantDetail.name ?? "",
      defaultCategoryId: merchantDetail.defaultCategoryId ?? null,
      defaultType: merchantDetail.defaultType ?? "",
      excludeDefault: !!merchantDetail.excludeDefault,
      notes: merchantDetail.notes ?? "",
    });
    setMerchantModalOpen(true);
  }

  function closeMerchantModal() {
    if (merchantSaving) return;
    setMerchantModalOpen(false);
    setMerchantEditingId(null);
    setMerchantDraft(emptyMerchantDraft());
  }

  async function onSaveMerchant(e: React.FormEvent) {
    e.preventDefault();
    if (!merchantDraft.name.trim()) {
      toast.error("Merchant name is required");
      return;
    }

    try {
      setMerchantSaving(true);
      const payload = {
        name: merchantDraft.name.trim(),
        defaultCategoryId: merchantDraft.defaultCategoryId,
        defaultType: merchantDraft.defaultType || null,
        excludeDefault: merchantDraft.excludeDefault,
        notes: merchantDraft.notes.trim() ? merchantDraft.notes.trim() : null,
      };

      if (merchantEditingId) {
        const updated = await updateMerchant(merchantEditingId, payload);
        toast.success("Merchant updated");
        closeMerchantModal();
        await refreshList({ keepSelection: true });
        await selectMerchant(updated.id);
      } else {
        const created = await createMerchant(payload);
        toast.success("Merchant created");
        closeMerchantModal();
        await refreshList({ keepSelection: true });
        await selectMerchant(created.id);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to save merchant");
    } finally {
      setMerchantSaving(false);
    }
  }

  async function onDeleteMerchant(id: string) {
    const m = merchants.find((x) => x.id === id);
    if (!confirm(`Delete merchant "${m?.name ?? id}" and all its matchers?`)) return;
    try {
      await deleteMerchant(id);
      toast.success("Merchant deleted");
      await refreshList({ keepSelection: false });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete merchant");
    }
  }

  // Matcher modal helpers
  function openCreateMatcher() {
    if (!selectedMerchantId) return;
    setMatcherEditingId(null);
    setMatcherDraft(emptyMatcherDraft());
    setMatcherModalOpen(true);
  }

  function openEditMatcher(m: Matcher) {
    setMatcherEditingId(m.id);
    setMatcherDraft({
      priority: String(m.priority ?? 10),
      enabled: !!m.enabled,
      matchMode: "regex",
      matchInput: m.matchType === "regex" ? `(?i)${m.pattern}` : m.pattern,
      wordBoundaries: true,
      overrideCategoryId: m.overrideCategoryId ?? null,
      overrideType: m.overrideType ?? "",
      overrideExclude: m.overrideExclude === null ? "inherit" : m.overrideExclude ? "true" : "false",
      conditionsJson: m.conditionsJson ?? "",
    });
    setMatcherModalOpen(true);
  }

  function closeMatcherModal() {
    if (matcherSaving) return;
    setMatcherModalOpen(false);
    setMatcherEditingId(null);
    setMatcherDraft(emptyMatcherDraft());
  }

  async function onSaveMatcher(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMerchantId) return;

    if (!computedRegex) {
      toast.error("Enter a match value");
      return;
    }

    const p = Number.parseInt(matcherDraft.priority || "10", 10);
    if (!Number.isFinite(p) || p < 0) {
      toast.error("Priority must be a non-negative integer");
      return;
    }

    let parsedConditions: string | null = null;
    if (matcherDraft.conditionsJson.trim()) {
      try {
        JSON.parse(matcherDraft.conditionsJson);
        parsedConditions = matcherDraft.conditionsJson.trim();
      } catch {
        toast.error("conditionsJson must be valid JSON");
        return;
      }
    }

    const overrideExcludeValue =
      matcherDraft.overrideExclude === "inherit"
        ? null
        : matcherDraft.overrideExclude === "true"
          ? true
          : false;

    try {
      setMatcherSaving(true);
      const payload = {
        merchantId: selectedMerchantId,
        priority: p,
        matchType: "regex" as const,
        pattern: computedRegex,
        overrideCategoryId: matcherDraft.overrideCategoryId,
        overrideType: matcherDraft.overrideType ? matcherDraft.overrideType : null,
        overrideExclude: overrideExcludeValue,
        enabled: matcherDraft.enabled,
        conditionsJson: parsedConditions,
      };

      if (matcherEditingId === null) {
        await createMatcher(payload);
        toast.success("Matcher created");
      } else {
        await updateMatcher(matcherEditingId, payload);
        toast.success("Matcher updated");
      }

      closeMatcherModal();
      await selectMerchant(selectedMerchantId);
      await refreshList({ keepSelection: true });
    } catch (e: any) {
      toast.error(e.message || "Failed to save matcher");
    } finally {
      setMatcherSaving(false);
    }
  }

  async function onDeleteMatcher(m: Matcher) {
    if (!confirm(`Delete matcher #${m.id}?`)) return;
    try {
      await deleteMatcher(m.id);
      toast.success("Matcher deleted");
      if (selectedMerchantId) await selectMerchant(selectedMerchantId);
      await refreshList({ keepSelection: true });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete matcher");
    }
  }

  async function onMoveMatcher(matcherId: number, dir: -1 | 1) {
    if (!merchantDetail) return;
    const current = matchers;
    const idx = current.findIndex((m) => m.id === matcherId);
    if (idx === -1) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= current.length) return;
    const swapped = current.slice();
    const t = swapped[idx]!;
    swapped[idx] = swapped[nextIdx]!;
    swapped[nextIdx] = t;

    try {
      const ids = swapped.map((m) => m.id);
      const updated = await reorderMatchers(ids, { merchantId: merchantDetail.id });
      setMerchantDetail((prev) => (prev ? { ...prev, matchers: updated } : prev));
    } catch (e: any) {
      toast.error(e.message || "Failed to reorder matchers");
    }
  }

  async function onTestMatcher(m: Matcher) {
    try {
      setMatcherTestRunningId(m.id);
      setMatcherTestResult(null);
      const input = parseExampleTransactionJson(exampleJson);
      const res = await testMatcher(m.id, input);
      setMatcherTestResult(res);
      toast.success(res.matched ? "Matched" : "No match");
    } catch (e: any) {
      toast.error(e.message || "Test failed");
    } finally {
      setMatcherTestRunningId(null);
    }
  }

  async function onTestMatcherAgainstTransactions(m: Matcher) {
    try {
      setMatcherTestRunningId(m.id);
      setMatcherTxnTestResult(null);
      const res = await testMatcherAgainstTransactions(m.id, { limit: 25, scanLimit: 500 });
      setMatcherTxnTestResult(res);
      toast.success(`Found ${res.returned} matches`);
    } catch (e: any) {
      toast.error(e.message || "Test transactions failed");
    } finally {
      setMatcherTestRunningId(null);
    }
  }

  const selectedName = useMemo(() => {
    if (!selectedMerchantId) return "";
    return merchants.find((m) => m.id === selectedMerchantId)?.name ?? "";
  }, [merchants, selectedMerchantId]);

  return (
    <div className="shell">
      <div className="row space">
        <div className="stack" style={{ gap: 4 }}>
          <h1>Rules</h1>
          <div className="muted">Merchants on the left. Matchers (rules) on the right.</div>
        </div>
      </div>

      <div className="split">
        <div className="panel">
          <div className="panel-header stack" style={{ gap: 10 }}>
            <div className="row space">
              <strong>Merchants</strong>
              <button className="primary" onClick={openCreateMerchant}>
                + Add
              </button>
            </div>
            <input
              value={merchantFilter}
              onChange={(e) => setMerchantFilter(e.target.value)}
              placeholder="Search merchants…"
            />
          </div>
          <div className="panel-body scroll stack" style={{ gap: 8 }}>
            {loading ? (
              <div className="muted">Loading…</div>
            ) : filteredMerchants.length === 0 ? (
              <div className="muted">No merchants.</div>
            ) : (
              filteredMerchants.map((m) => (
                <button
                  key={m.id}
                  className={m.id === selectedMerchantId ? "primary" : ""}
                  style={{ width: "100%", textAlign: "left" }}
                  onClick={() => selectMerchant(m.id)}
                >
                  {m.name}{" "}
                  <span className="muted" style={{ fontWeight: 700 }}>
                    ({m.matchersCount})
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="stack" style={{ gap: 12 }}>
          {!merchantDetail ? (
            <div className="card">
              <div className="muted">Select a merchant to view details.</div>
            </div>
          ) : (
            <>
              <div className="card stack">
                <div className="row space">
                  <div className="stack" style={{ gap: 6 }}>
                    <div style={{ fontWeight: 900, fontSize: 18 }}>{merchantDetail.name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      Default category:{" "}
                      {merchantDetail.defaultCategoryId
                        ? (() => {
                            const cat = categoryById.get(merchantDetail.defaultCategoryId!);
                            return cat ? categoryLabel(cat, categoryById) : merchantDetail.defaultCategoryId;
                          })()
                        : "(none)"}{" "}
                      • Default type: {merchantDetail.defaultType ?? "(none)"} • Exclude default:{" "}
                      {merchantDetail.excludeDefault ? "yes" : "no"}
                    </div>
                    {merchantDetail.notes ? (
                      <div className="muted" style={{ fontSize: 12 }}>
                        Notes: {merchantDetail.notes}
                      </div>
                    ) : null}
                  </div>

                  <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                    <button onClick={openEditMerchant}>Edit</button>
                    <button onClick={() => onDeleteMerchant(merchantDetail.id)}>Delete</button>
                  </div>
                </div>
              </div>

              <div className="card stack">
                <div className="row space">
                  <div className="stack" style={{ gap: 4 }}>
                    <strong>Matchers</strong>
                    <div className="muted" style={{ fontSize: 12 }}>
                      Merchant: <strong>{selectedName}</strong>
                    </div>
                  </div>
                  <button className="primary" onClick={openCreateMatcher}>
                    + Add matcher
                  </button>
                </div>

                {matchers.length === 0 ? (
                  <div className="muted">No matchers yet.</div>
                ) : (
                  <div className="stack" style={{ gap: 10 }}>
                    {matchers.map((m, idx) => {
                      const cat =
                        m.overrideCategoryId ? categoryById.get(m.overrideCategoryId) ?? null : null;
                      return (
                        <div key={m.id} className="card soft stack" style={{ gap: 10 }}>
                          <div className="row space" style={{ alignItems: "flex-start", gap: 12 }}>
                            <div className="stack" style={{ gap: 4 }}>
                              <div style={{ fontWeight: 900 }}>{matcherSummary(m)}</div>
                              <div className="muted" style={{ fontSize: 12 }}>
                                Category override:{" "}
                                {cat ? categoryLabel(cat, categoryById) : m.overrideCategoryId ?? "(inherit)"} • Type
                                override: {m.overrideType ?? "(inherit)"} • Exclude override:{" "}
                                {m.overrideExclude === null ? "(inherit)" : m.overrideExclude ? "exclude" : "include"}
                              </div>
                            </div>

                            <div className="row" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                              <button onClick={() => onMoveMatcher(m.id, -1)} disabled={idx === 0}>
                                ↑
                              </button>
                              <button onClick={() => onMoveMatcher(m.id, 1)} disabled={idx === matchers.length - 1}>
                                ↓
                              </button>
                              <button onClick={() => openEditMatcher(m)}>Edit</button>
                              <button onClick={() => onDeleteMatcher(m)}>Delete</button>
                            </div>
                          </div>

                          <div className="row" style={{ flexWrap: "wrap" }}>
                            <button onClick={() => onTestMatcher(m)} disabled={matcherTestRunningId === m.id}>
                              Test example
                            </button>
                            <button
                              onClick={() => onTestMatcherAgainstTransactions(m)}
                              disabled={matcherTestRunningId === m.id}
                            >
                              Test transactions
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="card stack">
                <strong>Example transaction JSON</strong>
                <textarea value={exampleJson} onChange={(e) => setExampleJson(e.target.value)} />

                {matcherTestResult ? (
                  <div className="card soft stack" style={{ padding: 14 }}>
                    <strong>Example test result</strong>
                    <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{JSON.stringify(matcherTestResult, null, 2)}</pre>
                  </div>
                ) : null}

                {matcherTxnTestResult ? (
                  <div className="card soft stack" style={{ padding: 14 }}>
                    <strong>Transaction scan result</strong>
                    <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                      {JSON.stringify(matcherTxnTestResult, null, 2)}
                    </pre>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Merchant modal */}
      <Modal
        title={merchantEditingId ? "Edit merchant" : "Create merchant"}
        open={merchantModalOpen}
        onClose={closeMerchantModal}
      >
        <form className="stack" onSubmit={onSaveMerchant}>
          <label>
            <span>Name</span>
            <input value={merchantDraft.name} onChange={(e) => setMerchantDraft((d) => ({ ...d, name: e.target.value }))} />
          </label>

          <label>
            <span>Default category (optional)</span>
            <select
              value={merchantDraft.defaultCategoryId ?? ""}
              onChange={(e) => setMerchantDraft((d) => ({ ...d, defaultCategoryId: e.target.value || null }))}
            >
              <option value="">(none)</option>
              {categories
                .slice()
                .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryLabel(c, categoryById)}
                  </option>
                ))}
            </select>
          </label>

          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            <label style={{ flex: 1, minWidth: 240 }}>
              <span>Default type (optional)</span>
              <select
                value={merchantDraft.defaultType}
                onChange={(e) => setMerchantDraft((d) => ({ ...d, defaultType: e.target.value }))}
              >
                <option value="">(none)</option>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ flex: 1, minWidth: 240 }}>
              <span>Exclude by default</span>
              <div className="row" style={{ justifyContent: "flex-start" }}>
                <input
                  type="checkbox"
                  checked={merchantDraft.excludeDefault}
                  onChange={(e) => setMerchantDraft((d) => ({ ...d, excludeDefault: e.target.checked }))}
                />
                <span className="muted">Exclude from KPIs/budgets</span>
              </div>
            </label>
          </div>

          <label>
            <span>Notes (optional)</span>
            <input value={merchantDraft.notes} onChange={(e) => setMerchantDraft((d) => ({ ...d, notes: e.target.value }))} />
          </label>

          <div className="row space" style={{ marginTop: 6 }}>
            <button type="button" onClick={closeMerchantModal} disabled={merchantSaving}>
              Cancel
            </button>
            <button className="primary" type="submit" disabled={merchantSaving}>
              {merchantSaving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Matcher modal */}
      <Modal
        title={matcherEditingId ? `Edit matcher #${matcherEditingId}` : "Create matcher"}
        open={matcherModalOpen}
        onClose={closeMatcherModal}
      >
        <form className="stack" onSubmit={onSaveMatcher}>
          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            <label style={{ width: 160 }}>
              <span>Priority</span>
              <input
                value={matcherDraft.priority}
                onChange={(e) => setMatcherDraft((d) => ({ ...d, priority: e.target.value }))}
              />
            </label>
            <label style={{ flex: 1, minWidth: 260 }}>
              <span>Enabled</span>
              <div className="row" style={{ justifyContent: "flex-start" }}>
                <input
                  type="checkbox"
                  checked={matcherDraft.enabled}
                  onChange={(e) => setMatcherDraft((d) => ({ ...d, enabled: e.target.checked }))}
                />
                <span className="muted">Apply during imports/tests</span>
              </div>
            </label>
          </div>

          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            <label style={{ flex: 1, minWidth: 260 }}>
              <span>Match mode</span>
              <select
                value={matcherDraft.matchMode}
                onChange={(e) => setMatcherDraft((d) => ({ ...d, matchMode: e.target.value as MatchMode }))}
              >
                <option value="auto">Auto</option>
                <option value="text">Text → regex</option>
                <option value="regex">Regex</option>
              </select>
            </label>
            <label style={{ flex: 1, minWidth: 260 }}>
              <span>Word boundaries</span>
              <div className="row" style={{ justifyContent: "flex-start" }}>
                <input
                  type="checkbox"
                  checked={matcherDraft.wordBoundaries}
                  onChange={(e) => setMatcherDraft((d) => ({ ...d, wordBoundaries: e.target.checked }))}
                />
                <span className="muted">Only applies in Text mode</span>
              </div>
            </label>
          </div>

          <label>
            <span>Match input (text or regex)</span>
            <input
              value={matcherDraft.matchInput}
              onChange={(e) => setMatcherDraft((d) => ({ ...d, matchInput: e.target.value }))}
              placeholder='e.g. wm supercenter OR wal[- ]?mart'
            />
          </label>

          <div className="muted" style={{ fontSize: 12 }}>
            Regex stored: <code>(?i){computedRegex || "(empty)"}</code>
          </div>

          <label>
            <span>Override category</span>
            <select
              value={matcherDraft.overrideCategoryId ?? ""}
              onChange={(e) => setMatcherDraft((d) => ({ ...d, overrideCategoryId: e.target.value || null }))}
            >
              <option value="">(Inherit merchant default)</option>
              {categories
                .slice()
                .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryLabel(c, categoryById)}
                  </option>
                ))}
            </select>
          </label>

          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            <label style={{ flex: 1, minWidth: 240 }}>
              <span>Override type</span>
              <select
                value={matcherDraft.overrideType}
                onChange={(e) => setMatcherDraft((d) => ({ ...d, overrideType: e.target.value }))}
              >
                <option value="">(Inherit merchant default)</option>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ flex: 1, minWidth: 240 }}>
              <span>Override exclude</span>
              <select
                value={matcherDraft.overrideExclude}
                onChange={(e) => setMatcherDraft((d) => ({ ...d, overrideExclude: e.target.value as any }))}
              >
                <option value="inherit">(Inherit merchant default)</option>
                <option value="false">Include</option>
                <option value="true">Exclude</option>
              </select>
            </label>
          </div>

          <label>
            <span>conditionsJson (optional)</span>
            <textarea
              value={matcherDraft.conditionsJson}
              onChange={(e) => setMatcherDraft((d) => ({ ...d, conditionsJson: e.target.value }))}
              placeholder='{"amountRange":{"min":-500,"max":-1}}'
            />
          </label>

          <div className="row space" style={{ marginTop: 6 }}>
            <button type="button" onClick={closeMatcherModal} disabled={matcherSaving}>
              Cancel
            </button>
            <button className="primary" type="submit" disabled={matcherSaving}>
              {matcherSaving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

