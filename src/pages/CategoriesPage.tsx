import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Modal } from "../components/Modal";
import { createCategory, deleteCategory, listCategories, seedDefaultCategories, updateCategory, type Category } from "../lib/categories";

type Draft = {
  name: string;
  sortOrder: string;
  color: string;
  parentId: string;
};

function emptyDraft(): Draft {
  return { name: "", sortOrder: "0", color: "", parentId: "" };
}

function draftFromCategory(c: Category): Draft {
  return {
    name: c.name ?? "",
    sortOrder: String(c.sortOrder ?? 0),
    color: c.color ?? "",
    parentId: c.parentId ?? "",
  };
}

function categoryLabel(cat: Category, byId: Map<string, Category>) {
  const parent = cat.parentId ? byId.get(cat.parentId) : null;
  return parent ? `${parent.name} / ${cat.name}` : cat.name;
}

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [addDraft, setAddDraft] = useState(() => emptyDraft());
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(() => emptyDraft());
  const [savingEdit, setSavingEdit] = useState(false);

  const [addSubForParentId, setAddSubForParentId] = useState<string | null>(null);
  const [subDraft, setSubDraft] = useState(() => emptyDraft());
  const [creatingSub, setCreatingSub] = useState(false);

  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const parents = useMemo(() => categories.filter((c) => !c.parentId).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)), [categories]);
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

  async function refresh() {
    try {
      setLoading(true);
      const data = await listCategories();
      setCategories(data);
    } catch (e: any) {
      toast.error(e.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openAdd() {
    setAddDraft(emptyDraft());
    setAddOpen(true);
  }

  function closeAdd() {
    if (creating) return;
    setAddOpen(false);
    setAddDraft(emptyDraft());
  }

  async function onSeed() {
    try {
      const res = await seedDefaultCategories();
      setCategories(res.categories);
      toast.success(res.created ? `Seeded ${res.created} categories` : "Categories already exist");
    } catch (e: any) {
      toast.error(e.message || "Failed to seed categories");
    }
  }

  async function onCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!addDraft.name.trim()) {
      toast.error("Name is required");
      return;
    }
    const so = Number.parseInt(addDraft.sortOrder || "0", 10);
    if (!Number.isFinite(so) || so < 0) {
      toast.error("Sort order must be a non-negative integer");
      return;
    }
    try {
      setCreating(true);
      const created = await createCategory({
        name: addDraft.name.trim(),
        sortOrder: so,
        color: addDraft.color.trim() || undefined,
      });
      setCategories((prev) => [...prev, created]);
      toast.success("Category created");
      closeAdd();
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to create category");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(c: Category) {
    setEditingId(c.id);
    setEditDraft(draftFromCategory(c));
  }

  function cancelEdit() {
    if (savingEdit) return;
    setEditingId(null);
    setEditDraft(emptyDraft());
  }

  async function onSaveEdit(id: string) {
    if (!editDraft.name.trim()) {
      toast.error("Name is required");
      return;
    }
    const so = Number.parseInt(editDraft.sortOrder || "0", 10);
    if (!Number.isFinite(so) || so < 0) {
      toast.error("Sort order must be a non-negative integer");
      return;
    }

    const current = categories.find((x) => x.id === id);
    if (!current) return;
    const isSub = !!current.parentId;
    const nextParentId = isSub ? (editDraft.parentId || null) : null;

    try {
      setSavingEdit(true);
      await updateCategory(id, {
        name: editDraft.name.trim(),
        sortOrder: so,
        color: editDraft.color.trim() ? editDraft.color.trim() : null,
        parentId: isSub ? nextParentId : null,
      });
      toast.success("Category updated");
      cancelEdit();
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to update category");
    } finally {
      setSavingEdit(false);
    }
  }

  async function onDelete(c: Category) {
    if (!confirm(`Delete category "${c.name}"? This may detach it from transactions and rules.`)) return;
    try {
      await deleteCategory(c.id);
      toast.success("Category deleted");
      if (editingId === c.id) cancelEdit();
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to delete category");
    }
  }

  function openAddSub(parentId: string) {
    setAddSubForParentId(parentId);
    setSubDraft({ ...emptyDraft(), parentId });
  }

  function closeAddSub() {
    if (creatingSub) return;
    setAddSubForParentId(null);
    setSubDraft(emptyDraft());
  }

  async function onCreateSubcategory(e: React.FormEvent, parentId: string) {
    e.preventDefault();
    if (!subDraft.name.trim()) {
      toast.error("Name is required");
      return;
    }
    const so = Number.parseInt(subDraft.sortOrder || "0", 10);
    if (!Number.isFinite(so) || so < 0) {
      toast.error("Sort order must be a non-negative integer");
      return;
    }
    try {
      setCreatingSub(true);
      await createCategory({
        name: subDraft.name.trim(),
        parentId,
        sortOrder: so,
        color: subDraft.color.trim() || undefined,
      });
      toast.success("Subcategory created");
      closeAddSub();
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to create subcategory");
    } finally {
      setCreatingSub(false);
    }
  }

  return (
    <div className="shell">
      <div className="row space">
        <div className="stack" style={{ gap: 4 }}>
          <h1>Categories</h1>
          <div className="muted">{loading ? "Loading…" : `${categories.length} total`}</div>
        </div>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <button onClick={onSeed} disabled={loading}>
            Seed defaults
          </button>
          <button className="primary" onClick={openAdd}>
            + Add category
          </button>
        </div>
      </div>

      <div className="card stack">
        {loading ? (
          <div className="muted">Loading…</div>
        ) : parents.length === 0 ? (
          <div className="muted">No categories yet.</div>
        ) : (
          <div className="stack" style={{ gap: 12 }}>
            {parents.map((p) => {
              const children = childrenByParent.get(p.id) ?? [];
              const editingParent = editingId === p.id;
              const showAddSub = addSubForParentId === p.id;

              return (
                <div key={p.id} className="card soft stack" style={{ gap: 10 }}>
                  <div className="row space" style={{ alignItems: "flex-start", gap: 12 }}>
                    {editingParent ? (
                      <div className="stack" style={{ gap: 8, flex: 1 }}>
                        <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
                          <label style={{ flex: 1, minWidth: 220 }}>
                            <span>Name</span>
                            <input
                              value={editDraft.name}
                              onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                            />
                          </label>
                          <label style={{ width: 130 }}>
                            <span>Sort</span>
                            <input
                              value={editDraft.sortOrder}
                              onChange={(e) => setEditDraft((d) => ({ ...d, sortOrder: e.target.value }))}
                            />
                          </label>
                          <label style={{ width: 160 }}>
                            <span>Color</span>
                            <input
                              value={editDraft.color}
                              onChange={(e) => setEditDraft((d) => ({ ...d, color: e.target.value }))}
                              placeholder="#7c9cff"
                            />
                          </label>
                        </div>
                        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                          <button onClick={cancelEdit} disabled={savingEdit}>
                            Cancel
                          </button>
                          <button className="primary" onClick={() => onSaveEdit(p.id)} disabled={savingEdit}>
                            {savingEdit ? "Saving…" : "Save"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="stack" style={{ gap: 6 }}>
                        <div style={{ fontWeight: 900 }}>{p.name}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {children.length} subcategories • sort {p.sortOrder}
                          {p.color ? ` • ${p.color}` : ""}
                        </div>
                      </div>
                    )}

                    {!editingParent ? (
                      <div className="row" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        <button onClick={() => openAddSub(p.id)}>Add subcategory</button>
                        <button onClick={() => startEdit(p)}>Edit</button>
                        <button onClick={() => onDelete(p)}>Delete</button>
                      </div>
                    ) : null}
                  </div>

                  {showAddSub ? (
                    <div className="card soft stack" style={{ padding: 14 }}>
                      <div style={{ fontWeight: 900, marginBottom: 8 }}>Add subcategory</div>
                      <form className="stack" onSubmit={(e) => onCreateSubcategory(e, p.id)}>
                        <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
                          <label style={{ flex: 1, minWidth: 220 }}>
                            <span>Name</span>
                            <input
                              value={subDraft.name}
                              onChange={(e) => setSubDraft((d) => ({ ...d, name: e.target.value }))}
                              placeholder="Groceries"
                            />
                          </label>
                          <label style={{ width: 130 }}>
                            <span>Sort</span>
                            <input
                              value={subDraft.sortOrder}
                              onChange={(e) => setSubDraft((d) => ({ ...d, sortOrder: e.target.value }))}
                            />
                          </label>
                          <label style={{ width: 160 }}>
                            <span>Color</span>
                            <input
                              value={subDraft.color}
                              onChange={(e) => setSubDraft((d) => ({ ...d, color: e.target.value }))}
                              placeholder="#7c9cff"
                            />
                          </label>
                        </div>
                        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                          <button type="button" onClick={closeAddSub} disabled={creatingSub}>
                            Cancel
                          </button>
                          <button className="primary" type="submit" disabled={creatingSub}>
                            {creatingSub ? "Creating…" : "Create"}
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : null}

                  {children.length > 0 ? (
                    <div className="stack" style={{ gap: 8 }}>
                      {children.map((c) => {
                        const editingChild = editingId === c.id;
                        return (
                          <div key={c.id} className="card soft" style={{ marginLeft: 10 }}>
                            <div className="row space" style={{ alignItems: "flex-start", gap: 12 }}>
                              {editingChild ? (
                                <div className="stack" style={{ gap: 8, flex: 1 }}>
                                  <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
                                    <label style={{ flex: 1, minWidth: 220 }}>
                                      <span>Name</span>
                                      <input
                                        value={editDraft.name}
                                        onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                                      />
                                    </label>
                                    <label style={{ width: 130 }}>
                                      <span>Sort</span>
                                      <input
                                        value={editDraft.sortOrder}
                                        onChange={(e) => setEditDraft((d) => ({ ...d, sortOrder: e.target.value }))}
                                      />
                                    </label>
                                    <label style={{ width: 160 }}>
                                      <span>Color</span>
                                      <input
                                        value={editDraft.color}
                                        onChange={(e) => setEditDraft((d) => ({ ...d, color: e.target.value }))}
                                        placeholder="#7c9cff"
                                      />
                                    </label>
                                    <label style={{ flex: 1, minWidth: 220 }}>
                                      <span>Move to</span>
                                      <select
                                        value={editDraft.parentId || ""}
                                        onChange={(e) => setEditDraft((d) => ({ ...d, parentId: e.target.value }))}
                                      >
                                        {parents.map((pp) => (
                                          <option key={pp.id} value={pp.id}>
                                            {pp.name}
                                          </option>
                                        ))}
                                      </select>
                                    </label>
                                  </div>
                                  <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                                    <button onClick={cancelEdit} disabled={savingEdit}>
                                      Cancel
                                    </button>
                                    <button className="primary" onClick={() => onSaveEdit(c.id)} disabled={savingEdit}>
                                      {savingEdit ? "Saving…" : "Save"}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="stack" style={{ gap: 4 }}>
                                  <div style={{ fontWeight: 900 }}>{c.name}</div>
                                  <div className="muted" style={{ fontSize: 12 }}>
                                    {categoryLabel(c, byId)} • sort {c.sortOrder}
                                    {c.color ? ` • ${c.color}` : ""}
                                  </div>
                                </div>
                              )}

                              {!editingChild ? (
                                <div className="row" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                                  <button onClick={() => startEdit(c)}>Edit</button>
                                  <button onClick={() => onDelete(c)}>Delete</button>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal title="Add category" open={addOpen} onClose={closeAdd}>
        <form className="stack" onSubmit={onCreateCategory}>
          <label>
            <span>Name</span>
            <input value={addDraft.name} onChange={(e) => setAddDraft((d) => ({ ...d, name: e.target.value }))} />
          </label>
          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            <label style={{ width: 130 }}>
              <span>Sort</span>
              <input
                value={addDraft.sortOrder}
                onChange={(e) => setAddDraft((d) => ({ ...d, sortOrder: e.target.value }))}
              />
            </label>
            <label style={{ flex: 1, minWidth: 200 }}>
              <span>Color (optional)</span>
              <input
                value={addDraft.color}
                onChange={(e) => setAddDraft((d) => ({ ...d, color: e.target.value }))}
                placeholder="#7c9cff"
              />
            </label>
          </div>
          <div className="row space" style={{ marginTop: 6 }}>
            <button type="button" onClick={closeAdd} disabled={creating}>
              Cancel
            </button>
            <button className="primary" type="submit" disabled={creating}>
              {creating ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

