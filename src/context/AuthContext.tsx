// finance-frontend/src/context/AuthContext.tsx
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { login as apiLogin, me as apiMe, register as apiRegister, logout as apiLogout, type User } from "../lib/auth";
import { getToken } from "../lib/api";

type AuthState = {
  user: User | null;
  initializing: boolean;
  error: string;
  status: string;
  isAuthed: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  refreshMe: () => Promise<void>;
  logout: () => void;
  clearMessages: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const isAuthed = useMemo(() => Boolean(getToken()) && Boolean(user), [user]);

  useEffect(() => {
    // bootstrap session if token exists
    if (!getToken()) {
      setInitializing(false);
      return;
    }

    (async () => {
      try {
        setError("");
        setStatus("Checking session...");
        const u = await apiMe();
        setUser(u);
        setStatus("");
      } catch (e: any) {
        setStatus("");
        setError(e.message || "Session check failed");
        apiLogout();
        setUser(null);
      } finally {
        setInitializing(false);
      }
    })();
  }, []);

  async function login(email: string, password: string) {
    try {
      setError("");
      setStatus("Signing in...");
      const u = await apiLogin(email, password);
      setUser(u);
      setStatus("");
      toast.success("Successfully logged in!");
    } catch (e: any) {
      const errorMessage = e.message || "Login failed";
      setError(errorMessage);
      setStatus("");
      toast.error(errorMessage);
      throw e;
    }
  }

  async function register(email: string, password: string, name?: string) {
    try {
      setError("");
      setStatus("Creating account...");
      const u = await apiRegister(email, password, name);
      setUser(u);
      setStatus("");
      toast.success("Account created successfully!");
    } catch (e: any) {
      const errorMessage = e.message || "Registration failed";
      setError(errorMessage);
      setStatus("");
      toast.error(errorMessage);
      throw e;
    }
  }

  async function refreshMe() {
    try {
      setError("");
      setStatus("Refreshing profile...");
      const u = await apiMe();
      setUser(u);
      setStatus("");
      toast.success("Profile refreshed");
    } catch (e: any) {
      const errorMessage = e.message || "Failed to refresh profile";
      setError(errorMessage);
      setStatus("");
      toast.error(errorMessage);
      throw e;
    }
  }

  function logout() {
    apiLogout();
    setUser(null);
    setError("");
    setStatus("");
  }

  function clearMessages() {
    setError("");
    setStatus("");
  }

  const value: AuthState = {
    user,
    initializing,
    error,
    status,
    isAuthed,
    login,
    register,
    refreshMe,
    logout,
    clearMessages,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
