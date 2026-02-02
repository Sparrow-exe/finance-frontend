// finance-frontend/src/lib/auth.ts
import { apiFetch, setToken, clearToken } from "./api";

export type User = {
  id: string;
  email: string;
  name: string | null;
  createdAt?: string;
};

export async function register(email: string, password: string, name?: string) {
  const res = await apiFetch<{ user: User; token: string }>("/api/auth/register", {
    method: "POST",
    json: { email, password, name },
  });

  setToken(res.token);
  return res.user;
}

export async function login(email: string, password: string) {
  const res = await apiFetch<{ user: User; token: string }>("/api/auth/login", {
    method: "POST",
    json: { email, password },
  });

  setToken(res.token);
  return res.user;
}

export async function me() {
  const res = await apiFetch<{ user: User }>("/api/auth/me", { method: "GET" });
  return res.user;
}

export function logout() {
  clearToken();
}
