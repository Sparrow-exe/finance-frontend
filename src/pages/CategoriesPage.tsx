// finance-frontend/src/pages/CategoriesPage.tsx
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import {
  createCategory,
  deleteCategory,
  listCategories,
  seedDefaultCategories,
  updateCategory,
  type Category,
} from "../lib/categories";

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<string>("0");
  const [color, setColor] = useState<string>("");
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState<Category | null>(null);
  const [editName, setEditName] = useState("");
  const [editParentId, setEditParentId] = useState<string>("");
  const [editSortOrder, setEditSortOrder] = useState<string>("0");
  const [editColor, setEditColor] = useState<string>("");
  const [savingEdit, setSavingEdit] = useState(false);

  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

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

  async function onSeed() {
    try {
      const res = await seedDefaultCategories();
      setCategories(res.categories);
      toast.success(res.created ? `Seeded ${res.created} categories` : "Categories already exist");
    } catch (e: any) {
      toast.error(e.message || "Failed to seed categories");
    }
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }

    const so = Number.parseInt(sortOrder || "0", 10);
    if (!Number.isFinite(so) || so < 0) {
      toast.error("Sort order must be a non-negative integer");
      return;
    }

    try {
      setCreating(true);
      const created = await createCategory({
        name: name.trim(),
        parentId: parentId || undefined,
        sortOrder: so,
        color: color.trim() || undefined,
      });
      setCategories((prev) => [...prev, created].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)));
      setName("");
      setParentId("");
      setSortOrder("0");
      setColor("");
      toast.success("Category created");
    } catch (e: any) {
      toast.error(e.message || "Failed to create category");
    } finally {
      setCreating(false);
    }
  }

  function onEditStart(c: Category) {
    setEditing(c);
    setEditName(c.name);
    setEditParentId(c.parentId ?? "");
    setEditSortOrder(String(c.sortOrder ?? 0));
    setEditColor(c.color ?? "");
  }

  function onEditCancel() {
    setEditing(null);
    setSavingEdit(false);
  }

  async function onEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;

    if (!editName.trim()) {
      toast.error("Name is required");
      return;
    }

    const so = Number.parseInt(editSortOrder || "0", 10);
    if (!Number.isFinite(so) || so < 0) {
      toast.error("Sort order must be a non-negative integer");
      return;
    }

    try {
      setSavingEdit(true);
      const updated = await updateCategory(editing.id, {
        name: editName.trim(),
        parentId: editParentId ? editParentId : null,
        sortOrder: so,
        color: editColor.trim() ? editColor.trim() : null,
      });
      setCategories((prev) =>
        prev
          .map((x) => (x.id === updated.id ? updated : x))
          .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      );
      toast.success("Category updated");
      setEditing(null);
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
      setCategories((prev) => prev.filter((x) => x.id !== c.id));
      toast.success("Category deleted");
      if (editing?.id === c.id) setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to delete category");
    }
  }

  function categoryLabel(c: Category) {
    const parent = c.parentId ? byId.get(c.parentId) : null;
    return parent ? `${parent.name} → ${c.name}` : c.name;
  }

  return (
    <div className="page">
      <div className="container stack">
        <header className="row space">
          <div className="stack" style={{ gap: 6 }}>
            <h1>Categories</h1>
            <div className="muted">{loading ? "Loading..." : `${categories.length} total`}</div>
          </div>

          <div className="row" style={{ flexWrap: "wrap" }}>
            <Link to="/">Dashboard</Link>
            <Link to="/rules">Rules</Link>
            <button onClick={onSeed} disabled={loading}>
              Seed defaults
            </button>
          </div>
        </header>

        <div className="card stack">
          <h3>Create category</h3>
          <form className="stack" onSubmit={onCreate}>
            <label>
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Groceries" />
            </label>

            <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
              <label style={{ flex: 1, minWidth: 180 }}>
                Parent (optional)
                <select value={parentId} onChange={(e) => setParentId(e.target.value)}>
                  <option value="">(none)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {categoryLabel(c)}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ flex: 1, minWidth: 180 }}>
                Sort order
                <input value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
              </label>
            </div>

            <label>
              Color (optional)
              <input value={color} onChange={(e) => setColor(e.target.value)} placeholder="#7c9cff" />
            </label>

            <div className="row space">
              <div className="muted" style={{ fontSize: 13 }}>
                Tip: lower sort order appears first
              </div>
              <button className="primary" type="submit" disabled={creating}>
                {creating ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </div>

        <div className="card stack">
          <h3>Your categories</h3>

          {loading ? (
            <div className="muted">Loading categories...</div>
          ) : categories.length === 0 ? (
            <div className="muted">No categories yet.</div>
          ) : (
            <div className="stack">
              {categories.map((c) => (
                <div key={c.id} className="card" style={{ background: "transparent" }}>
                  <div className="row space" style={{ alignItems: "flex-start" }}>
                    <div className="stack" style={{ gap: 6 }}>
                      <div style={{ fontWeight: 700 }}>{categoryLabel(c)}</div>
                      <div className="muted" style={{ fontSize: 13 }}>
                        Sort: {c.sortOrder}
                        {c.color ? ` • ${c.color}` : ""}
                      </div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        ID: {c.id}
                      </div>
                    </div>

                    <div className="row" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                      <button onClick={() => onEditStart(c)}>Edit</button>
                      <button onClick={() => onDelete(c)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {editing ? (
          <div className="card stack">
            <h3>Edit category</h3>
            <form className="stack" onSubmit={onEditSave}>
              <label>
                Name
                <input value={editName} onChange={(e) => setEditName(e.target.value)} />
              </label>

              <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
                <label style={{ flex: 1, minWidth: 180 }}>
                  Parent
                  <select value={editParentId} onChange={(e) => setEditParentId(e.target.value)}>
                    <option value="">(none)</option>
                    {categories
                      .filter((c) => c.id !== editing.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {categoryLabel(c)}
                        </option>
                      ))}
                  </select>
                </label>
                <label style={{ flex: 1, minWidth: 180 }}>
                  Sort order
                  <input value={editSortOrder} onChange={(e) => setEditSortOrder(e.target.value)} />
                </label>
              </div>

              <label>
                Color
                <input value={editColor} onChange={(e) => setEditColor(e.target.value)} placeholder="#7c9cff" />
              </label>

              <div className="row space">
                <button type="button" onClick={onEditCancel} disabled={savingEdit}>
                  Cancel
                </button>
                <button className="primary" type="submit" disabled={savingEdit}>
                  {savingEdit ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
}

