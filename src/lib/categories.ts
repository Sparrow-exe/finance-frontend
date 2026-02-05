// finance-frontend/src/lib/categories.ts
import { apiFetch } from "./api";

export type Category = {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
  color: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function listCategories() {
  const res = await apiFetch<{ categories: Category[] }>(`/api/categories`, { method: "GET" });
  return res.categories;
}

export async function createCategory(input: {
  name: string;
  parentId?: string;
  sortOrder?: number;
  color?: string;
}) {
  const res = await apiFetch<{ category: Category }>(`/api/categories`, {
    method: "POST",
    json: input as Record<string, any>,
  });
  return res.category;
}

export async function updateCategory(
  id: string,
  input: Partial<{
    name: string;
    parentId: string | null;
    sortOrder: number;
    color: string | null;
  }>
) {
  const res = await apiFetch<{ category: Category }>(`/api/categories/${id}`, {
    method: "PATCH",
    json: input as Record<string, any>,
  });
  return res.category;
}

export async function deleteCategory(id: string) {
  await apiFetch<{ ok: true }>(`/api/categories/${id}`, { method: "DELETE" });
}

export async function seedDefaultCategories() {
  const res = await apiFetch<{ ok: true; created: number; categories: Category[] }>(`/api/categories/seed`, {
    method: "POST",
  });
  return res;
}

