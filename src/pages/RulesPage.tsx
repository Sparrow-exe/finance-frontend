import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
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

function CategoryPicker(props: {
  label: string;
  categories: Category[];
  valueId: string | null;
  onChange: (valueId: string | null) => void;
  inheritLabel: string;
}) {
  const { label, categories, valueId, onChange, inheritLabel } = props;
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const parents = useMemo(() => categories.filter((c) => !c.parentId), [categories]);
  const childrenByParent = useMemo(() => {
    const m = new Map<string, Category[]>();
    for (const c of categories) {
      if (!c.parentId) continue;
      const arr = m.get(c.parentId) ?? [];
      arr.push(c);
      m.set(c.parentId, arr);
    }
    for (const [k, arr] of m) {
      arr.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      m.set(k, arr);
    }
    return m;
  }, [categories]);

  const { parentId, childId } = useMemo(() => {
    if (!valueId) return { parentId: "", childId: "" };
    const cat = byId.get(valueId);
    if (cat?.parentId) return { parentId: cat.parentId, childId: cat.id };
    return { parentId: valueId, childId: "" };
  }, [valueId, byId]);

  const children = parentId ? childrenByParent.get(parentId) ?? [] : [];

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="muted">{label}</div>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <label style={{ flex: 1 }}>
          <span>Category</span>
          <select
            value={parentId}
            onChange={(e) => {
              const next = e.target.value || "";
              if (!next) {
                onChange(null);
              } else {
                onChange(next);
              }
            }}
          >
            <option value="">{inheritLabel}</option>
            {parents
              .slice()
              .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>

        <label style={{ flex: 1 }}>
          <span>Subcategory</span>
          <select
            value={childId}
            disabled={!parentId || children.length === 0}
            onChange={(e) => {
              const next = e.target.value || "";
              if (!parentId) return;
              if (!next) onChange(parentId);
              else onChange(next);
            }}
          >
            <option value="">(No subcategory)</option>
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {valueId && (
        <div className="muted" style={{ fontSize: 12 }}>
          Selected: {(() => {
            const cat = byId.get(valueId);
            return cat ? categoryLabel(cat, byId) : valueId;
          })()}
        </div>
      )}
    </div>
  );
}

function matcherSummary(m: Matcher) {
  const base = `#${m.id} • p${m.priority} • ${m.enabled ? "on" : "off"}`;
  const pattern = m.matchType === "regex" ? `(?i)${m.pattern}` : m.pattern;
  return `${base} • ${m.matchType}: ${pattern}`;
}

function parseExampleTransactionJson(s: string): { description: string; memo?: string; merchant?: string } {
  const parsed = JSON.parse(s);
  const description = String(parsed.descriptionRaw ?? parsed.description ?? "");
  const memo = parsed.memo !== undefined ? String(parsed.memo ?? "") : undefined;
  const merchant = parsed.merchantCanonical !== undefined ? String(parsed.merchantCanonical ?? "") : undefined;
  return { description, memo, merchant };
}

export function RulesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [merchants, setMerchants] = useState<MerchantSummary[]>([]);
  const [selectedMerchantId, setSelectedMerchantId] = useState<string | null>(null);
  const [merchantDetail, setMerchantDetail] = useState<MerchantDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // merchant editor
  const [merchantEditingId, setMerchantEditingId] = useState<string | null>(null);
  const [merchantName, setMerchantName] = useState("");
  const [merchantDefaultCategoryId, setMerchantDefaultCategoryId] = useState<string | null>(null);
  const [merchantDefaultType, setMerchantDefaultType] = useState<string>("");
  const [merchantExcludeDefault, setMerchantExcludeDefault] = useState(false);
  const [merchantNotes, setMerchantNotes] = useState("");
  const [merchantSaving, setMerchantSaving] = useState(false);

  // matcher editor
  const [matcherEditingId, setMatcherEditingId] = useState<number | null>(null);
  const [priority, setPriority] = useState<string>("10");
  const [enabled, setEnabled] = useState(true);
  const [conditionsJson, setConditionsJson] = useState("");

  const [overrideCategoryId, setOverrideCategoryId] = useState<string | null>(null);
  const [overrideType, setOverrideType] = useState<string>(""); // "" = inherit
  const [overrideExclude, setOverrideExclude] = useState<"inherit" | "true" | "false">("inherit");

  const [matchMode, setMatchMode] = useState<MatchMode>("auto");
  const [matchInput, setMatchInput] = useState("");
  const [wordBoundaries, setWordBoundaries] = useState(true);
  const [matcherSaving, setMatcherSaving] = useState(false);

  // testing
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

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const computedRegex = useMemo(() => {
    const input = matchInput.trim();
    if (!input) return "";
    const mode: MatchMode = matchMode === "auto" ? (hasRegexMeta(input) ? "regex" : "text") : matchMode;
    if (mode === "text") return buildRegexFromText(input, { wordBoundaries });
    return normalizeRegexInput(input);
  }, [matchInput, matchMode, wordBoundaries]);

  const matchers = useMemo(() => merchantDetail?.matchers ?? [], [merchantDetail]);

  function resetMerchantEditor() {
    setMerchantEditingId(null);
    setMerchantName("");
    setMerchantDefaultCategoryId(null);
    setMerchantDefaultType("");
    setMerchantExcludeDefault(false);
    setMerchantNotes("");
  }

  function startEditMerchant(m: MerchantDetail | MerchantSummary) {
    setMerchantEditingId(m.id);
    setMerchantName(m.name ?? "");
    setMerchantDefaultCategoryId(m.defaultCategoryId ?? null);
    setMerchantDefaultType(m.defaultType ?? "");
    setMerchantExcludeDefault(!!m.excludeDefault);
    setMerchantNotes(m.notes ?? "");
  }

  function resetMatcherEditor() {
    setMatcherEditingId(null);
    setPriority("10");
    setEnabled(true);
    setConditionsJson("");
    setOverrideCategoryId(null);
    setOverrideType("");
    setOverrideExclude("inherit");
    setMatchMode("auto");
    setMatchInput("");
    setWordBoundaries(true);
  }

  function startEditMatcher(m: Matcher) {
    setMatcherEditingId(m.id);
    setPriority(String(m.priority ?? 10));
    setEnabled(!!m.enabled);
    setConditionsJson(m.conditionsJson ?? "");
    setOverrideCategoryId(m.overrideCategoryId ?? null);
    setOverrideType(m.overrideType ?? "");
    setOverrideExclude(m.overrideExclude === null ? "inherit" : m.overrideExclude ? "true" : "false");

    setMatchMode("regex");
    setMatchInput(m.matchType === "regex" ? `(?i)${m.pattern}` : m.pattern);
    setWordBoundaries(true);
  }

  async function refresh() {
    try {
      setLoading(true);
      const [cats, ms] = await Promise.all([listCategories(), listMerchants()]);
      setCategories(cats);
      setMerchants(ms);

      const nextSelected = selectedMerchantId ?? ms[0]?.id ?? null;
      setSelectedMerchantId(nextSelected);
      if (nextSelected) {
        const detail = await getMerchant(nextSelected);
        setMerchantDetail(detail);
      } else {
        setMerchantDetail(null);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to load merchants/rules");
    } finally {
      setLoading(false);
    }
  }

  async function loadMerchant(id: string) {
    try {
      setLoading(true);
      const detail = await getMerchant(id);
      setSelectedMerchantId(id);
      setMerchantDetail(detail);
      resetMatcherEditor();
      setMatcherTestResult(null);
      setMatcherTxnTestResult(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to load merchant");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSaveMerchant(e: React.FormEvent) {
    e.preventDefault();
    const name = merchantName.trim();
    if (!name) {
      toast.error("Merchant name is required");
      return;
    }

    try {
      setMerchantSaving(true);
      const payload = {
        name,
        defaultCategoryId: merchantDefaultCategoryId,
        defaultType: merchantDefaultType || null,
        excludeDefault: merchantExcludeDefault,
        notes: merchantNotes.trim() ? merchantNotes.trim() : null,
      };

      if (merchantEditingId) {
        const updated = await updateMerchant(merchantEditingId, payload);
        setMerchantDetail((prev) => (prev?.id === updated.id ? updated : prev));
        toast.success("Merchant updated");
        resetMerchantEditor();
        await refresh();
        await loadMerchant(updated.id);
      } else {
        const created = await createMerchant(payload);
        toast.success("Merchant created");
        resetMerchantEditor();
        await refresh();
        await loadMerchant(created.id);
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
      resetMerchantEditor();
      resetMatcherEditor();
      setMatcherTestResult(null);
      setMatcherTxnTestResult(null);
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to delete merchant");
    }
  }

  async function onSaveMatcher(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMerchantId) {
      toast.error("Select a merchant first");
      return;
    }
    if (!computedRegex) {
      toast.error("Enter a match value");
      return;
    }

    const p = Number.parseInt(priority || "10", 10);
    if (!Number.isFinite(p) || p < 0) {
      toast.error("Priority must be a non-negative integer");
      return;
    }

    let parsedConditions: string | null = null;
    if (conditionsJson.trim()) {
      try {
        JSON.parse(conditionsJson);
        parsedConditions = conditionsJson.trim();
      } catch {
        toast.error("conditionsJson must be valid JSON");
        return;
      }
    }

    const overrideExcludeValue =
      overrideExclude === "inherit" ? null : overrideExclude === "true" ? true : false;

    try {
      setMatcherSaving(true);
      const payload = {
        merchantId: selectedMerchantId,
        priority: p,
        matchType: "regex" as const,
        pattern: computedRegex,
        overrideCategoryId,
        overrideType: overrideType ? overrideType : null,
        overrideExclude: overrideExcludeValue,
        enabled,
        conditionsJson: parsedConditions,
      };

      if (matcherEditingId === null) {
        const created = await createMatcher(payload);
        setMerchantDetail((prev) =>
          prev && prev.id === selectedMerchantId
            ? { ...prev, matchers: [...prev.matchers, created].sort((a, b) => a.priority - b.priority || a.id - b.id) }
            : prev
        );
        toast.success("Matcher created");
      } else {
        const updated = await updateMatcher(matcherEditingId, payload);
        setMerchantDetail((prev) =>
          prev && prev.id === selectedMerchantId
            ? {
                ...prev,
                matchers: prev.matchers.map((m) => (m.id === updated.id ? updated : m)).sort((a, b) => a.priority - b.priority || a.id - b.id),
              }
            : prev
        );
        toast.success("Matcher updated");
      }

      resetMatcherEditor();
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
      setMerchantDetail((prev) =>
        prev ? { ...prev, matchers: prev.matchers.filter((x) => x.id !== m.id) } : prev
      );
      toast.success("Matcher deleted");
      if (matcherEditingId === m.id) resetMatcherEditor();
    } catch (e: any) {
      toast.error(e.message || "Failed to delete matcher");
    }
  }

  async function onMoveMatcher(matcherId: number, dir: -1 | 1) {
    if (!merchantDetail) return;
    const current = merchantDetail.matchers.slice().sort((a, b) => a.priority - b.priority || a.id - b.id);
    const idx = current.findIndex((m) => m.id === matcherId);
    if (idx === -1) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= current.length) return;
    const swapped = current.slice();
    const t = swapped[idx];
    swapped[idx] = swapped[nextIdx];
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

  const selectedMerchantName = useMemo(
    () => merchants.find((m) => m.id === selectedMerchantId)?.name ?? "",
    [merchants, selectedMerchantId]
  );

  return (
    <div className="page">
      <div className="container stack" style={{ width: "min(980px, 100%)" }}>
        <header className="row space">
          <div className="stack" style={{ gap: 6 }}>
            <h1>Rules</h1>
            <div className="muted">Define merchants, then add one or more matchers per merchant.</div>
          </div>
          <div className="row">
            <Link to="/">Dashboard</Link>
          </div>
        </header>

        {loading ? (
          <div className="card">
            <div className="muted">Loading…</div>
          </div>
        ) : (
          <div className="stack" style={{ gap: 12 }}>
            <div className="card stack">
              <div className="row space">
                <div>
                  <strong>Merchants</strong>
                  <div className="muted" style={{ fontSize: 12 }}>
                    Select a merchant to manage its matchers.
                  </div>
                </div>
                <button onClick={() => startEditMerchant({ id: "", name: "", defaultCategoryId: null, defaultType: null, excludeDefault: false, notes: null, createdAt: "", updatedAt: "", userId: "", matchersCount: 0 })}>
                  New merchant
                </button>
              </div>

              {merchants.length === 0 ? (
                <div className="muted">No merchants yet.</div>
              ) : (
                <div className="stack" style={{ gap: 8 }}>
                  {merchants.map((m) => (
                    <div key={m.id} className="row space" style={{ gap: 10 }}>
                      <button
                        className={m.id === selectedMerchantId ? "primary" : ""}
                        style={{ flex: 1, textAlign: "left" }}
                        onClick={() => loadMerchant(m.id)}
                      >
                        {m.name} <span className="muted">({m.matchersCount})</span>
                      </button>
                      <button onClick={() => startEditMerchant(m)}>Edit</button>
                      <button onClick={() => onDeleteMerchant(m.id)}>Delete</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card stack">
              <div className="row space">
                <div>
                  <strong>{merchantEditingId ? "Edit merchant" : "Create merchant"}</strong>
                  {merchantEditingId && (
                    <div className="muted" style={{ fontSize: 12 }}>
                      Editing: {merchants.find((m) => m.id === merchantEditingId)?.name ?? merchantEditingId}
                    </div>
                  )}
                </div>
                <button onClick={resetMerchantEditor} disabled={merchantSaving}>
                  Clear
                </button>
              </div>

              <form className="stack" onSubmit={onSaveMerchant}>
                <label>
                  <span>Name</span>
                  <input value={merchantName} onChange={(e) => setMerchantName(e.target.value)} placeholder="Walmart" />
                </label>

                <CategoryPicker
                  label="Default category (optional)"
                  categories={categories}
                  valueId={merchantDefaultCategoryId}
                  onChange={setMerchantDefaultCategoryId}
                  inheritLabel="(No default category)"
                />

                <div className="row">
                  <label style={{ flex: 1 }}>
                    <span>Default type (optional)</span>
                    <select value={merchantDefaultType} onChange={(e) => setMerchantDefaultType(e.target.value)}>
                      <option value="">(No default type)</option>
                      {TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={{ flex: 1 }}>
                    <span>Exclude by default</span>
                    <div className="row" style={{ justifyContent: "flex-start" }}>
                      <input
                        type="checkbox"
                        checked={merchantExcludeDefault}
                        onChange={(e) => setMerchantExcludeDefault(e.target.checked)}
                      />
                      <span className="muted">Exclude matched transactions from KPIs/budgets</span>
                    </div>
                  </label>
                </div>

                <label>
                  <span>Notes</span>
                  <input value={merchantNotes} onChange={(e) => setMerchantNotes(e.target.value)} placeholder="Optional" />
                </label>

                <button className="primary" type="submit" disabled={merchantSaving}>
                  {merchantEditingId ? "Save merchant" : "Create merchant"}
                </button>
              </form>
            </div>

            <div className="card stack">
              <div className="row space">
                <div>
                  <strong>Matchers</strong>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {selectedMerchantId ? (
                      <>
                        Merchant: <strong>{selectedMerchantName}</strong>
                      </>
                    ) : (
                      "Select a merchant to manage matchers."
                    )}
                  </div>
                </div>
                <button onClick={resetMatcherEditor} disabled={matcherSaving}>
                  New matcher
                </button>
              </div>

              {!selectedMerchantId ? (
                <div className="muted">Select a merchant above.</div>
              ) : (
                <>
                  <form className="stack" onSubmit={onSaveMatcher}>
                    <div className="row">
                      <label style={{ flex: 1 }}>
                        <span>Priority</span>
                        <input value={priority} onChange={(e) => setPriority(e.target.value)} placeholder="10" />
                      </label>
                      <label style={{ flex: 1 }}>
                        <span>Enabled</span>
                        <div className="row" style={{ justifyContent: "flex-start" }}>
                          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
                          <span className="muted">Apply during imports/tests</span>
                        </div>
                      </label>
                    </div>

                    <div className="row">
                      <label style={{ flex: 1 }}>
                        <span>Match mode</span>
                        <select value={matchMode} onChange={(e) => setMatchMode(e.target.value as MatchMode)}>
                          <option value="auto">Auto</option>
                          <option value="text">Text → regex</option>
                          <option value="regex">Regex</option>
                        </select>
                      </label>
                      <label style={{ flex: 1 }}>
                        <span>Word boundaries</span>
                        <div className="row" style={{ justifyContent: "flex-start" }}>
                          <input
                            type="checkbox"
                            checked={wordBoundaries}
                            onChange={(e) => setWordBoundaries(e.target.checked)}
                          />
                          <span className="muted">Only applies in Text mode</span>
                        </div>
                      </label>
                    </div>

                    <label>
                      <span>Match input (text or regex)</span>
                      <input
                        value={matchInput}
                        onChange={(e) => setMatchInput(e.target.value)}
                        placeholder='e.g. wm supercenter OR wal[- ]?mart'
                      />
                    </label>

                    <div className="muted" style={{ fontSize: 12 }}>
                      Regex stored: <code>(?i){computedRegex || "(empty)"}</code>
                    </div>

                    <CategoryPicker
                      label="Override category (optional)"
                      categories={categories}
                      valueId={overrideCategoryId}
                      onChange={setOverrideCategoryId}
                      inheritLabel="(Inherit merchant default)"
                    />

                    <div className="row">
                      <label style={{ flex: 1 }}>
                        <span>Override type</span>
                        <select value={overrideType} onChange={(e) => setOverrideType(e.target.value)}>
                          <option value="">(Inherit merchant default)</option>
                          {TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label style={{ flex: 1 }}>
                        <span>Override exclude</span>
                        <select value={overrideExclude} onChange={(e) => setOverrideExclude(e.target.value as any)}>
                          <option value="inherit">(Inherit merchant default)</option>
                          <option value="false">Include</option>
                          <option value="true">Exclude</option>
                        </select>
                      </label>
                    </div>

                    <label>
                      <span>conditionsJson (optional)</span>
                      <textarea
                        value={conditionsJson}
                        onChange={(e) => setConditionsJson(e.target.value)}
                        placeholder='{"amountRange":{"min":-500,"max":-1}}'
                      />
                    </label>

                    <button className="primary" type="submit" disabled={matcherSaving}>
                      {matcherEditingId === null ? "Create matcher" : "Save matcher"}
                    </button>
                  </form>

                  <div className="stack" style={{ gap: 10 }}>
                    <div className="row space" style={{ marginTop: 8 }}>
                      <strong>Matcher list</strong>
                      <span className="muted" style={{ fontSize: 12 }}>
                        {matchers.length} total
                      </span>
                    </div>

                    {matchers.length === 0 ? (
                      <div className="muted">No matchers yet.</div>
                    ) : (
                      matchers
                        .slice()
                        .sort((a, b) => a.priority - b.priority || a.id - b.id)
                        .map((m, idx, arr) => (
                          <div key={m.id} className="card stack" style={{ padding: 14, background: "transparent" }}>
                            <div className="row space" style={{ alignItems: "flex-start" }}>
                              <div className="stack" style={{ gap: 4 }}>
                                <div style={{ fontWeight: 700 }}>{matcherSummary(m)}</div>
                                <div className="muted" style={{ fontSize: 12 }}>
                                  Category override:{" "}
                                  {m.overrideCategoryId ? (() => {
                                    const cat = categoryById.get(m.overrideCategoryId);
                                    return cat ? categoryLabel(cat, categoryById) : m.overrideCategoryId;
                                  })() : "(inherit)"}{" "}
                                  • Type override: {m.overrideType ?? "(inherit)"} • Exclude override:{" "}
                                  {m.overrideExclude === null ? "(inherit)" : m.overrideExclude ? "exclude" : "include"}
                                </div>
                              </div>

                              <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-end" }}>
                                <button onClick={() => onMoveMatcher(m.id, -1)} disabled={idx === 0}>
                                  ↑
                                </button>
                                <button onClick={() => onMoveMatcher(m.id, 1)} disabled={idx === arr.length - 1}>
                                  ↓
                                </button>
                                <button onClick={() => startEditMatcher(m)}>Edit</button>
                                <button onClick={() => onDeleteMatcher(m)}>Delete</button>
                              </div>
                            </div>

                            <div className="row" style={{ flexWrap: "wrap" }}>
                              <button
                                onClick={() => onTestMatcher(m)}
                                disabled={matcherTestRunningId === m.id}
                              >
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
                        ))
                    )}
                  </div>

                  <div className="stack" style={{ gap: 10, marginTop: 10 }}>
                    <strong>Example transaction JSON</strong>
                    <textarea value={exampleJson} onChange={(e) => setExampleJson(e.target.value)} />

                    {matcherTestResult && (
                      <div className="card stack" style={{ padding: 14, background: "transparent" }}>
                        <strong>Example test result</strong>
                        <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                          {JSON.stringify(matcherTestResult, null, 2)}
                        </pre>
                      </div>
                    )}

                    {matcherTxnTestResult && (
                      <div className="card stack" style={{ padding: 14, background: "transparent" }}>
                        <strong>Transaction scan result</strong>
                        <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                          {JSON.stringify(matcherTxnTestResult, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
